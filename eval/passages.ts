/** The parts of the search experiment that the live site does not use, because they lost. See eval/retrieval.ts. */
import { ftsQuery } from "../worker/src/search.ts";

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
