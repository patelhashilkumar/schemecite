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
 * How many numbers of each embedding are kept. 5,268 schemes x 900 fits the free 5 million stored numbers;
 * all 1,024 would not. The cost in accuracy is measured in results/schemes.json.
 */
export const DIMENSIONS = 900;
const NEAR = 50;
/** Schemes whose full text is read for one question. */
const SCHEMES = 4;
const MAX_CONTEXTS = 60;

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

/**
 * With a known state: other states' schemes are dropped. Either way the all-India schemes get every second place,
 * because 36 states have schemes that look alike and would otherwise fill the top.
 */
export function preferState(schemes: Scheme[], wanted: string[]): Scheme[] {
  const first = wanted.length ? schemes.filter(({ states }) => states.some((state) => wanted.includes(state))) : schemes;
  const india = schemes.filter(({ states }) => states.includes("All"));
  const mixed = new Set<Scheme>();
  for (let i = 0; i < Math.max(first.length, india.length); i++) {
    for (const scheme of [first[i], india.find((s) => !mixed.has(s) && s !== first[i])]) if (scheme) mixed.add(scheme);
  }
  return [...mixed];
}

/** Ids in Vectorize stop at 64 bytes, and two official ones are longer. All of them are plain ASCII. */
export const vectorId = (id: string) => id.slice(0, 64);

async function schemesById(db: D1Database, ids: string[]): Promise<Scheme[]> {
  if (!ids.length) return [];
  const { results } = await db
    .prepare(`SELECT id, vector_id, name, states FROM schemes WHERE vector_id IN (${ids.map(() => "?").join(", ")})`)
    .bind(...ids.map(vectorId))
    .all<{ id: string; vector_id: string; name: string; states: string }>();
  const found = new Map(results.map(({ id, vector_id, name, states }) => [vector_id, { id, name, states: states.split("|") }]));
  return ids.flatMap((id) => found.get(vectorId(id)) ?? []);
}

/** A word in a scheme's name counts five times as much as one in its summary. */
export async function schemesByWords(db: D1Database, input: string, k = NEAR): Promise<Scheme[]> {
  const query = ftsQuery(input);
  if (!query) return [];
  const { results } = await db
    .prepare("SELECT id FROM schemes_fts WHERE schemes_fts MATCH ? ORDER BY bm25(schemes_fts, 0, 5, 1) LIMIT ?")
    .bind(query, k)
    .all<{ id: string }>();
  return schemesById(db, results.map(({ id }) => id));
}

/** The schemes closest in meaning. Word search takes over when that is down or its free quota is used up. */
export async function findSchemes(env: Env, input: string, state?: string): Promise<Scheme[]> {
  const near = await embed(env.AI, [input])
    .then(([vector]) => env.VECTORS.query(vector!.slice(0, DIMENSIONS), { topK: NEAR }))
    .then(({ matches }) => schemesById(env.DB, matches.map(({ id }) => id)))
    .catch((error: Error) => {
      console.error(JSON.stringify({ part: "vector search", error: error.message }));
      return [];
    });
  const found = near.length ? near : await schemesByWords(env.DB, input);
  const named = statesNamed(input);
  return preferState(found, named.length ? named : state ? [state] : []);
}

/** The passages closest to the question, from the official English text of the closest schemes. */
export async function search(env: Env, input: string, state?: string, k = 5): Promise<Passage[]> {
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
  if (passages.length <= k) return passages;
  const contexts = passages.map(({ schemeName, state, text }) => ({ text: `${schemeName} (${state})\n${text}` }));
  const scored = (await env.AI.run("@cf/baai/bge-m3", { query: input, contexts })) as {
    response?: { id?: number; score?: number }[];
  };
  if (!scored.response?.length) throw new Error("no passage scores returned");
  return scored.response
    .toSorted((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, k)
    .flatMap(({ id }) => passages[id ?? -1] ?? []);
}
