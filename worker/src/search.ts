import type { PageLanguage } from "./languages.ts";
import { loadOfficial } from "./official.ts";
import stateNames from "./states.json" with { type: "json" };

export interface Passage {
  id: string;
  schemeId: string;
  schemeName: string;
  state: string;
  section: "benefits" | "eligibility" | "documents" | "apply" | "other";
  lang: PageLanguage;
  text: string;
  url: string;
  fetchedAt: string;
}

const MAX_WORDS = 12;

/** The same steps as normalise() in ingest/text.py. The index was built with them, so queries need them too. */
export function normalise(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\p{Nd}/gu, (digit) => {
      // Digits of a script stand together in Unicode. Their zeros end in 6 (scripts of India) or 0 (Arabic).
      const code = digit.codePointAt(0)!;
      if (code >= 0x0900 && code < 0x0e00) return String((code & 15) - 6);
      return code >= 0x0600 && code < 0x0700 ? String(code & 15) : digit;
    });
}

/** Any word may match, and better matches rank higher. Quotes stop FTS5 reading a word as an operator. */
export function ftsQuery(input: string): string {
  const words = normalise(input).match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
  return words
    .slice(0, MAX_WORDS)
    .map((word) => `"${word}"`)
    .join(" OR ");
}

/** Turns text into numbers that are close together when meanings are close, in any language. */
export async function embed(ai: Ai, texts: string[]): Promise<number[][]> {
  const output = await ai.run("@cf/baai/bge-m3", { text: texts });
  if (!("data" in output) || !output.data) throw new Error("no embedding returned");
  return output.data;
}

/**
 * How many numbers of each embedding are kept. 5,342 vectors x 900 fits the free 5 million stored numbers;
 * all 1,024 would not. The cost in accuracy is measured in results/schemes.json.
 */
export const DIMENSIONS = 900;
const NEAR = 50;
/** Schemes whose full text is read for one question. */
export const SCHEMES = 6;
const MAX_CONTEXTS = 90;

export interface Scheme {
  id: string;
  name: string;
  states: string[];
}

/** Names of a state in all languages. Short ones, such as "Goa", must be a whole word: "goat" is not Goa. */
export function statesNamed(input: string): string[] {
  const words = normalise(input).toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
  const text = ` ${words.join(" ")} `;
  return Object.entries(stateNames as Record<string, string[]>)
    .filter(([, names]) =>
      names.some((name) => {
        const plain = (normalise(name).toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).join(" ");
        return text.includes([...plain].length < 5 ? ` ${plain} ` : ` ${plain}`);
      }),
    )
    .map(([state]) => state);
}

/** One from each list in turn. */
export function alternate<T>(first: T[], second: T[]): T[] {
  return Array.from({ length: Math.max(first.length, second.length) }, (_, i) => [...first.slice(i, i + 1), ...second.slice(i, i + 1)]).flat();
}

/** Joins a ranking by meaning and one by shared words. The numbers were chosen on eval/questions.jsonl only. */
export function mergeRanks(near: string[], words: string[]): string[] {
  const score = new Map<string, number>();
  for (const [list, weight] of [[near, 1], [words, 0.5]] as const) {
    list.forEach((id, i) => score.set(id, (score.get(id) ?? 0) + weight / (11 + i)));
  }
  return [...score.keys()].toSorted((a, b) => score.get(b)! - score.get(a)!);
}

/**
 * Ids in Vectorize stop at 64 bytes, and two official ones are longer. All of them are plain ASCII.
 * Each vector is filed under one state, so a scheme of several states has more copies: "id~2", "id~3".
 */
export const vectorId = (id: string, copy = 0) => id.slice(0, 64) + (copy ? `~${copy + 1}` : "");

async function schemesById(db: D1Database, ids: string[]): Promise<Scheme[]> {
  const wanted = [...new Set(ids.map((id) => id.replace(/~\d+$/, "")))];
  if (!wanted.length) return [];
  const { results } = await db
    .prepare(`SELECT id, vector_id, name, states FROM schemes WHERE vector_id IN (${wanted.map(() => "?").join(", ")})`)
    .bind(...wanted)
    .all<{ id: string; vector_id: string; name: string; states: string }>();
  const found = new Map(results.map(({ id, vector_id, name, states }) => [vector_id, { id, name, states: states.split("|") }]));
  return wanted.flatMap((id) => found.get(id) ?? []);
}

/**
 * Schemes that share words with the question: all-India ones, or those of the wanted states (of every state if none).
 * A word in a scheme's name counts five times as much as one in its summary.
 */
export async function schemesByWords(db: D1Database, input: string, group: "All" | string[], k = NEAR): Promise<Scheme[]> {
  const query = ftsQuery(input);
  if (!query) return [];
  const states = group === "All" ? ["All"] : group;
  const where = states.length ? states.map(() => "'|' || states || '|' LIKE '%|' || ? || '|%'").join(" OR ") : "states <> 'All'";
  const { results } = await db
    .prepare(
      `SELECT id FROM schemes_fts WHERE schemes_fts MATCH ? AND id IN (SELECT id FROM schemes WHERE ${where})
       ORDER BY bm25(schemes_fts, 0, 5, 1) LIMIT ?`,
    )
    .bind(query, ...states, k)
    .all<{ id: string }>();
  return schemesById(db, results.map(({ id }) => vectorId(id)));
}

/**
 * All-India schemes and state schemes are searched apart and then take turns. Together, the look-alike schemes of
 * 36 states would fill the top. The state in the question beats the one chosen on the page. Other states' are left out.
 * Without env.VECTORS, or when that is down or its free quota is used up, only shared words count.
 */
export async function findSchemes(
  env: { DB: D1Database } & Partial<Pick<Env, "AI" | "VECTORS">>,
  input: string,
  state?: string,
): Promise<Scheme[]> {
  const named = statesNamed(input);
  const wanted = named.length ? named.slice(0, 3) : state ? [state] : [];
  const { DB, AI, VECTORS } = env;
  const near = async (): Promise<Scheme[]> => {
    if (!AI || !VECTORS) return [];
    const [vector] = await embed(AI, [input]);
    const values = vector!.slice(0, DIMENSIONS);
    const answers = await Promise.all([
      VECTORS.query(values, { topK: NEAR, namespace: "All" }),
      ...(wanted.length ? wanted.map((namespace) => VECTORS.query(values, { topK: NEAR, namespace })) : [VECTORS.query(values, { topK: 100 })]),
    ]);
    // Each answer is asked for by itself, because D1 allows 100 values in one statement.
    const lists = await Promise.all(answers.map(({ matches }) => schemesById(DB, matches.map(({ id }) => id))));
    return lists.flat();
  };
  const [byMeaning, indiaWords, stateWords] = await Promise.all([
    near().catch((error: Error) => {
      console.error(JSON.stringify({ part: "vector search", error: error.message }));
      return [];
    }),
    schemesByWords(DB, input, "All"),
    schemesByWords(DB, input, wanted),
  ]);
  const all = new Map([...byMeaning, ...indiaWords, ...stateWords].map((scheme) => [scheme.id, scheme]));
  const ids = (schemes: Scheme[]) => [...new Set(schemes.map(({ id }) => id))];
  const isIndian = ({ states }: Scheme) => states.includes("All");
  const isWanted = (s: Scheme) => !isIndian(s) && (!wanted.length || s.states.some((one) => wanted.includes(one)));
  const india = mergeRanks(ids(byMeaning.filter(isIndian)), ids(indiaWords));
  const own = mergeRanks(ids(byMeaning.filter(isWanted)), ids(stateWords));
  return (wanted.length ? alternate(own, india) : alternate(india, own)).map((id) => all.get(id)!);
}

/**
 * bge-m3 does not report its cost, so it is worked out: 1,075 Neurons per million tokens, about 3.5 letters each.
 * On 24 December 2026 Cloudflare counted about 35 Neurons a question for it, more than for the answer itself.
 */
export const embeddingNeurons = (letters: number): number => (letters / 3.5 / 1e6) * 1075;

/** Keeps the order, but no more than n passages of one scheme. */
export function atMostEach<T extends { schemeId: string }>(passages: T[], n: number): T[] {
  const seen = new Map<string, number>();
  return passages.filter(({ schemeId }) => {
    seen.set(schemeId, (seen.get(schemeId) ?? 0) + 1);
    return seen.get(schemeId)! <= n;
  });
}

/** One scheme with many close passages would otherwise push out the right one. */
const PER_SCHEME = 3;
/** Passages of state schemes among those answered from, when nobody said which state. */
const FROM_STATES = 3;

/**
 * The passages closest to the question, from the official English text of the closest schemes.
 * If no state is known, those of all-India schemes come first, so that nobody is offered Haryana's scheme by chance.
 */
export async function search(
  env: Env,
  input: string,
  state?: string,
  k = 8,
  onCost: (neurons: number) => void = () => {},
): Promise<Passage[]> {
  const schemes = (await findSchemes(env, input, state)).slice(0, SCHEMES);
  const pages = await Promise.all(
    schemes.map(({ id }) =>
      loadOfficial(env.DB, id, "en").catch((error: Error) => {
        console.error(JSON.stringify({ part: "official text", id, error: error.message }));
        return null;
      }),
    ),
  );
  const passages = pages.flatMap((page) => page?.passages ?? []).slice(0, MAX_CONTEXTS);
  const india = new Set(schemes.filter(({ states }) => states.includes("All")).map(({ id }) => id));
  const known = state || statesNamed(input).length;
  const choose = (all: Passage[]) => {
    const sorted = atMostEach(all, PER_SCHEME);
    if (known) return sorted.slice(0, k);
    const own = sorted.filter(({ schemeId }) => !india.has(schemeId));
    const national = sorted.filter(({ schemeId }) => india.has(schemeId)).slice(0, k - Math.min(own.length, FROM_STATES));
    return [...national, ...own.slice(0, FROM_STATES)];
  };
  if (passages.length <= k) return choose(passages);
  const contexts = passages.map(({ schemeName, state, text }) => ({ text: `${schemeName} (${state})\n${text}` }));
  onCost(embeddingNeurons(contexts.reduce((sum, { text }) => sum + text.length + input.length, 0)));
  const scored = (await env.AI.run("@cf/baai/bge-m3", { query: input, contexts })) as {
    response?: { id?: number; score?: number }[];
  };
  if (!scored.response?.length) throw new Error("no passage scores returned");
  return choose(scored.response.toSorted((a, b) => (b.score ?? 0) - (a.score ?? 0)).flatMap(({ id }) => passages[id ?? -1] ?? []));
}
