/**
 * Searches a day for all visitors together. Vectorize's free limit is 30 million dimensions a month:
 * 900 a day x 31 days x 1,024 dimensions is 28.6 million. Word search alone would allow far more.
 */
export const DAILY_CAP = 900;
/** Questions a day for one visitor. A repeated question is answered from the cache and is not counted. */
export const QUESTIONS_PER_DAY = 10;
/** Neurons a day for this app. The account's free 10,000 are shared with my other live projects. */
export const NEURON_CAP = 3500;
/** Set aside before each question and corrected afterwards, so many questions at once cannot pass the cap. */
export const RESERVED = 80;

/** Counts this search. False once today's cap is reached, and then nothing more is written. */
export async function underDailyCap(db: D1Database): Promise<boolean> {
  const row = await db
    .prepare(
      `INSERT INTO usage (day, searches) VALUES (date('now'), 1)
       ON CONFLICT (day) DO UPDATE SET searches = searches + 1 WHERE searches < ?
       RETURNING searches`,
    )
    .bind(DAILY_CAP)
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
