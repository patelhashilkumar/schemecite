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
    .replace(/[\u0966-\u096F]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
    .replace(/[\u0AE6-\u0AEF]/g, (digit) => String(digit.charCodeAt(0) - 0x0ae6));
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

const DEPTH = 20;

async function vectorIds(env: Env, input: string): Promise<string[]> {
  const [vector] = await embed(env.AI, [input]);
  const { matches } = await env.VECTORS.query(vector!, { topK: DEPTH });
  return matches.map(({ id }) => id);
}

/** Word search and meaning search together. If meaning search is down or out of quota, words alone still work. */
export async function search(env: Env, input: string, k = 5): Promise<{ passage: Passage; score: number }[]> {
  const [words, meaning] = await Promise.all([
    keywordIds(env.DB, input, DEPTH),
    vectorIds(env, input).catch((error: Error) => {
      console.error(JSON.stringify({ part: "vector search", error: error.message }));
      return [];
    }),
  ]);
  const ranked = merge([words, meaning]).slice(0, k);
  const passages = await passagesById(env.DB, ranked.map(({ id }) => id));
  return passages.map((passage) => ({ passage, score: ranked.find(({ id }) => id === passage.id)!.score }));
}
