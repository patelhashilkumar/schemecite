export interface Passage {
  id: string;
  schemeId: string;
  schemeName: string;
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

export async function search(db: D1Database, query: string, k = 5): Promise<{ passage: Passage; score: number }[]> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.scheme_id AS schemeId, p.scheme_name AS schemeName, p.section, p.lang, p.text, p.url,
              p.fetched_at AS fetchedAt, -bm25(passages_fts) AS score
       FROM passages_fts JOIN passages p ON p.id = passages_fts.id
       WHERE passages_fts MATCH ? ORDER BY score DESC LIMIT ?`,
    )
    .bind(query, k)
    .all<Passage & { score: number }>();
  return results.map(({ score, ...passage }) => ({ passage, score }));
}
