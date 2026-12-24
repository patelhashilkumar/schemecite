/**
 * Measures search: is a passage holding the right answer among the first five?
 *
 *   npm run eval:retrieval
 *
 * Uses the same functions as the live Worker, the public passages in a separate local D1, and real
 * Workers AI calls for embeddings and the reranker (about 500 Neurons the first time). Both are
 * kept in data/, so a second run costs almost nothing. Writes results/retrieval.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { DEPTH, keywordIds, merge, preferState } from "./passages.ts";
import { embed } from "../worker/src/search.ts";

const lines = (path: string) => readFileSync(path, "utf8").trim().split("\n").map((line) => JSON.parse(line));

const { env, dispose } = await getPlatformProxy<Env>({ persist: { path: ".wrangler/eval/v3" } });
const { results: passages } = await env.DB.prepare(
  "SELECT id, scheme_id AS schemeId, scheme_name AS name, names, state, text FROM passages",
).all<{ id: string; schemeId: string; name: string; names: string; state: string; text: string }>();
// `npm run eval:retrieval fresh` uses questions written after search was finished, on schemes it was never tuned with.
const set = process.argv[2] ?? "questions";
const questions = lines(`eval/${set}.jsonl`);
const states = new Map(passages.map((p) => [p.id, p.state]));
const withNames = (p: { names: string; text: string }) => `${p.names}\n${p.text}`;
const byId = new Map(passages.map((p) => [p.id, p]));

const CACHE = "data/vectors.json";
const vectors: Record<string, number[]> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
const wanted = [...passages.map(withNames), ...questions.map((q) => q.question)];
const missing = wanted.filter((text) => !vectors[text]);
for (let i = 0; i < missing.length; i += 25) {
  const batch = missing.slice(i, i + 25);
  (await embed(env.AI, batch)).forEach((v, j) => (vectors[batch[j]!] = v.map((n) => Number(n.toFixed(6)))));
  writeFileSync(CACHE, JSON.stringify(vectors));
  console.log(`embedded ${Math.min(i + 25, missing.length)} of ${missing.length}`);
}
// The file that `wrangler vectorize upsert` reads.
writeFileSync(
  "data/vectors.ndjson",
  passages.map((p) => JSON.stringify({ id: p.id, values: vectors[withNames(p)] })).join("\n"),
);

const unit = (v: number[]) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const index = passages.map((p) => ({ id: p.id, v: unit(vectors[withNames(p)]!) }));
function vectorIds(question: string): string[] {
  const q = unit(vectors[question]!);
  return index
    .map(({ id, v }) => ({ id, s: v.reduce((sum, x, i) => sum + x * q[i]!, 0) }))
    .sort((a, b) => b.s - a.s).slice(0, DEPTH).map(({ id }) => id);
}
const RERANKED = "data/reranked.json";
const reranked: Record<string, string[]> = existsSync(RERANKED) ? JSON.parse(readFileSync(RERANKED, "utf8")) : {};
async function rerank(question: string, ids: string[]): Promise<string[]> {
  const key = [question, ...ids].join("|");
  if (reranked[key]) return reranked[key];
  const contexts = ids.map((id) => ({ text: `${byId.get(id)!.name}\n${byId.get(id)!.text}` }));
  const { response } = (await env.AI.run("@cf/baai/bge-reranker-base", { query: question, contexts })) as {
    response: { id: number; score: number }[];
  };
  reranked[key] = response.sort((a, b) => b.score - a.score).map(({ id }) => ids[id]!);
  writeFileSync(RERANKED, JSON.stringify(reranked));
  return reranked[key];
}

const tally: Record<string, Record<string, number>> = {};
const asked: Record<string, number> = {};
const misses: { id: string; question: string; missedBy: string[]; mergedTop: string[] }[] = [];
for (const q of questions.filter((q) => q.schemeId)) {
  const fact = new RegExp(q.fact.replace("(?i)", ""), q.fact.startsWith("(?i)") ? "i" : "");
  const hit = (ids: string[]) =>
    ids.slice(0, 5).some((id) => byId.get(id)!.schemeId === q.schemeId && fact.test(byId.get(id)!.text));
  const keyword = preferState(await keywordIds(env.DB, q.question, DEPTH), states, q.question);
  const vector = preferState(vectorIds(q.question), states, q.question);
  const merged = merge([keyword, vector]).map(({ id }) => id).slice(0, 20);
  const methods = { keyword, vector, merged, "merged+reranker": await rerank(q.question, merged) };
  asked[q.lang] = (asked[q.lang] ?? 0) + 1;
  const missedBy: string[] = [];
  for (const [method, ids] of Object.entries(methods)) {
    (tally[method] ??= {})[q.lang] = (tally[method]![q.lang] ?? 0) + (hit(ids) ? 1 : 0);
    if (!hit(ids)) missedBy.push(method);
  }
  if (missedBy.length) misses.push({ id: q.id, question: q.question, missedBy, mergedTop: merged.slice(0, 5) });
}
await dispose();

const report = { date: new Date().toISOString(), passages: passages.length, asked, top5: tally, misses };
mkdirSync("results", { recursive: true });
writeFileSync(`results/retrieval${set === "questions" ? "" : `-${set}`}.json`, JSON.stringify(report, null, 1) + "\n");
console.log(asked);
console.table(tally);
