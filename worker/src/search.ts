export interface Passage {
  id: string;
  schemeId: string;
  schemeName: string;
  state: string;
  section: "benefits" | "eligibility" | "documents" | "apply" | "other";
  lang: "en" | "hi" | "gu";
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

/** Reciprocal rank fusion: score = sum(1 / (60 + rank)). Needs only ranks, so the two searches need no shared scale. */
export function merge(lists: string[][]): { id: string; score: number }[] {
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, index) => scores.set(id, (scores.get(id) ?? 0) + 1 / (61 + index)));
  }
  return [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}

/** A word in the scheme or state name counts five times as much as one in the text. */
export async function keywordIds(db: D1Database, input: string, k: number): Promise<string[]> {
  const query = ftsQuery(input);
  if (!query) return [];
  const { results } = await db
    .prepare("SELECT id FROM passages_fts WHERE passages_fts MATCH ? ORDER BY bm25(passages_fts, 0, 5, 1) LIMIT ?")
    .bind(query, k)
    .all<{ id: string }>();
  return results.map(({ id }) => id);
}

/** Turns text into numbers that are close together when meanings are close, in any language. */
export async function embed(ai: Ai, texts: string[]): Promise<number[][]> {
  const output = await ai.run("@cf/baai/bge-m3", { text: texts });
  if (!("data" in output) || !output.data) throw new Error("no embedding returned");
  return output.data;
}

export async function passagesById(db: D1Database, ids: string[]): Promise<Passage[]> {
  if (!ids.length) return [];
  const { results } = await db
    .prepare(
      `SELECT id, scheme_id AS schemeId, scheme_name AS schemeName, state, section, lang, text, url,
              fetched_at AS fetchedAt
       FROM passages WHERE id IN (${ids.map(() => "?").join(", ")})`,
    )
    .bind(...ids)
    .all<Passage>();
  return ids.flatMap((id) => results.find((passage) => passage.id === id) ?? []);
}

/** How many near passages to look at before the state rule. */
export const DEPTH = 50;
const STATE_NAMES = { Gujarat: /gujarat|गुजरात|ગુજરાત/i, Punjab: /punjab|पंजाब|પંજાબ/i };

/** If the question names a state, drop other states' schemes and move that state's own schemes up. */
export function preferState(ids: string[], states: Map<string, string>, input: string): string[] {
  const named = Object.entries(STATE_NAMES).filter(([, name]) => name.test(input)).map(([state]) => state);
  if (!named.length) return ids;
  const own = ids.filter((id) => named.includes(states.get(id) ?? ""));
  const allowed = ids.filter((id) => own.includes(id) || states.get(id) === "Central");
  return merge([own, allowed]).map(({ id }) => id);
}

async function vectorIds(env: Env, input: string): Promise<string[]> {
  const [vector] = await embed(env.AI, [input]);
  const { matches } = await env.VECTORS.query(vector!, { topK: DEPTH });
  return matches.map(({ id }) => id);
}

/**
 * Meaning search, which beat word search and both merged versions (results/retrieval.json).
 * Word search takes over when meaning search is down or its free quota is used up.
 */
export async function search(env: Env, input: string, k = 5): Promise<Passage[]> {
  const ids = await vectorIds(env, input).catch((error: Error) => {
    console.error(JSON.stringify({ part: "vector search", error: error.message }));
    return [];
  });
  const found = await passagesById(env.DB, ids.length ? ids : await keywordIds(env.DB, input, DEPTH));
  const byId = new Map(found.map((passage) => [passage.id, passage]));
  const states = new Map(found.map(({ id, state }) => [id, state]));
  return preferState([...states.keys()], states, input).slice(0, k).map((id) => byId.get(id)!);
}
