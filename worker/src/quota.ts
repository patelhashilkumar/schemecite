/**
 * Questions a day for all visitors together. Each one asks the vector index up to twice (more only if several states
 * are named). Vectorize's free limit is 30 million dimensions a month: (2 x 440 a day x 31 days + 5,342 vectors) x 900
 * dimensions is 29.4 million.
 */
export const SEARCHES_PER_DAY = 440;
/** Pages read from myscheme.gov.in in a day, so that we are never a burden to it. Each is kept for a week. */
export const OFFICIAL_PER_DAY = 3000;
/** Questions a day for one visitor. A repeated question is answered from the cache and is not counted. */
export const QUESTIONS_PER_DAY = 10;
/** Neurons a day for this app. The account's free 10,000 are shared with my other live projects. */
export const NEURON_CAP = 3500;
/** Set aside before each question and corrected afterwards, so many questions at once cannot pass the cap. */
export const RESERVED = 100;

/** Adds one to today's total. False once the cap is reached, and then nothing more is written. */
export async function underCap(db: D1Database, kind: "search" | "official", cap: number): Promise<boolean> {
  const row = await db
    .prepare(
      `INSERT INTO counts (day, kind, n) VALUES (date('now'), ?, 1)
       ON CONFLICT (day, kind) DO UPDATE SET n = n + 1 WHERE n < ?
       RETURNING n`,
    )
    .bind(kind, cap)
    .first();
  return row !== null;
}

export async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Counts this question for this visitor. False once the visitor has used today's questions. */
export async function visitorMayAsk(db: D1Database, address: string): Promise<boolean> {
  const [, salt] = await db.batch<{ salt: string }>([
    db.prepare("DELETE FROM visits WHERE day < date('now')"),
    db
      .prepare(
        `INSERT INTO spend (day, neurons, salt) VALUES (date('now'), 0, ?)
         ON CONFLICT (day) DO UPDATE SET neurons = neurons RETURNING salt`,
      )
      .bind(crypto.randomUUID()),
    db.prepare("UPDATE spend SET salt = '' WHERE day < date('now')"),
  ]);
  const row = await db
    .prepare(
      `INSERT INTO visits (day, visitor, asked) VALUES (date('now'), ?, 1)
       ON CONFLICT (day, visitor) DO UPDATE SET asked = asked + 1 WHERE asked < ?
       RETURNING asked`,
    )
    .bind(await hash(salt!.results[0]!.salt + address), QUESTIONS_PER_DAY)
    .first();
  return row !== null;
}

export async function reserveNeurons(db: D1Database): Promise<boolean> {
  const row = await db
    .prepare("UPDATE spend SET neurons = neurons + ?1 WHERE day = date('now') AND neurons + ?1 <= ?2 RETURNING neurons")
    .bind(RESERVED, NEURON_CAP)
    .first();
  return row !== null;
}

/** Replaces the reservation with what Cloudflare really charged. */
export async function settleNeurons(db: D1Database, used: number): Promise<void> {
  await db.prepare("UPDATE spend SET neurons = neurons + ? WHERE day = date('now')").bind(used - RESERVED).run();
}
