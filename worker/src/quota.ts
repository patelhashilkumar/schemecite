/** Searches a day for all visitors together. D1's free limit is shared with my other live projects. */
export const DAILY_CAP = 3000;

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
