/**
 * Among all 5,267 schemes, is the right one within the four whose full text is read?
 *
 *   npm run eval:schemes
 *
 * Asks the live vector index, with the same code as the site. About 10 Neurons. Writes results/schemes.json.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { findSchemes, schemesByWords } from "../worker/src/search.ts";
import { readQuestions } from "./shared.ts";

const { env, dispose } = await getPlatformProxy<Env>({ persist: { path: ".wrangler/live/v3" } });
const total = await env.DB.prepare("SELECT count(*) AS n FROM schemes").first<number>("n");
const report: Record<string, unknown> = { date: new Date().toISOString(), total };
for (const [name, file] of [["main", "eval/questions.jsonl"], ["fresh", "eval/fresh.jsonl"]] as const) {
  const asked: Record<string, number> = {};
  const meaning: Record<string, number> = {};
  const words: Record<string, number> = {};
  const misses: unknown[] = [];
  for (const q of readQuestions(file).filter((q) => q.schemeId)) {
    asked[q.lang] = (asked[q.lang] ?? 0) + 1;
    const found = (await findSchemes(env, q.question)).slice(0, 4).map(({ id }) => id);
    const byWords = (await schemesByWords(env.DB, q.question)).slice(0, 4).map(({ id }) => id);
    meaning[q.lang] = (meaning[q.lang] ?? 0) + Number(found.includes(q.schemeId!));
    words[q.lang] = (words[q.lang] ?? 0) + Number(byWords.includes(q.schemeId!));
    if (!found.includes(q.schemeId!)) misses.push({ id: q.id, wanted: q.schemeId, found });
  }
  report[name] = { asked, rightSchemeInTop4: { meaning, words }, misses };
  console.log(name, { asked, meaning, words });
  console.log(misses);
}
await dispose();
mkdirSync("results", { recursive: true });
writeFileSync("results/schemes.json", JSON.stringify(report, null, 1) + "\n");
