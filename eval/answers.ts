/**
 * Asks the whole pipeline (search, answer, check) and scores it by rule.
 *
 *   npm run eval:answers
 *
 * 36 questions with a known answer and all 27 trick questions, in English, Hindi and Gujarati. About 50 Neurons each,
 * so answers are kept in results/answers.json and only missing ones are asked again. Also writes the ones not known to be
 * wrong to public/examples.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { ask } from "../worker/src/ask.ts";
import { LANGUAGES, type PageLanguage } from "../worker/src/languages.ts";
import { hidePersonal } from "../worker/src/privacy.ts";
import { type SavedAnswer, isRight, median, readQuestions, score } from "./shared.ts";

/** Twelve facts, one per kind of question; the first ten are also the saved examples on the site. */
const FACTS = [
  "kisan-amount", "widow-gujarat", "house-village", "pmsby-premium", "solar-subsidy", "apy-age", "vendor-collateral",
  "ration-free", "pragati-amount", "matru-age", "kisan-tax", "breadwinner",
];
const OUT = "results/answers.json";
type Row = SavedAnswer & { neurons: number; ms: number };
const saved: Row[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).rows : [];
const done = new Set(saved.map(({ id }) => id));
const all = readQuestions("eval/questions.jsonl");
const wanted = all.filter((q) => q.lang !== "hi-latn" && (!q.schemeId || FACTS.includes(q.id.split(".")[0]!)));
const extra = JSON.parse(readFileSync("eval/other-languages.json", "utf8")) as Record<string, string>;
for (const [lang, question] of Object.entries(extra)) wanted.push({ id: `kisan-amount.${lang}`, lang, question, schemeId: "pm-kisan", fact: "6000" });

const { env, dispose } = await getPlatformProxy<Env>({ persist: { path: ".wrangler/live/v3" } });
mkdirSync("results", { recursive: true });
const summary = () => ({
  ...score(saved),
  medianSeconds: (median(saved.map((r) => r.ms)) ?? 0) / 1000,
  medianNeurons: median(saved.map((r) => r.neurons)),
  totalNeurons: Math.round(saved.reduce((sum, r) => sum + r.neurons, 0)),
});

for (const q of wanted.filter(({ id }) => !done.has(id))) {
  const cost = { neurons: 0 };
  const start = Date.now();
  try {
    const answer = await ask(env, { input: hidePersonal(q.question), lang: q.lang as PageLanguage }, cost);
    saved.push({ id: q.id, lang: q.lang, question: q.question, trick: !q.schemeId, schemeId: q.schemeId, neurons: Number(cost.neurons.toFixed(1)), ms: Date.now() - start, answer });
    console.log(q.id, answer.refused ? "REFUSED" : answer.output.slice(0, 140), `${cost.neurons.toFixed(0)}N ${Date.now() - start}ms`);
  } catch (error) {
    console.log(q.id, "ERROR", (error as Error).message);
  }
  writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString(), summary: summary(), rows: saved }, null, 1) + "\n");
}
await dispose();

const examples = Object.fromEntries(
  Object.keys(LANGUAGES).map((lang) => [
    lang,
    FACTS.slice(0, 10).flatMap((fact) => {
      const row = saved.find((r) => r.id === `${fact}.${lang}`);
      return row && !row.answer.refused && isRight(row) !== false ? [{ input: row.question, ...row.answer }] : [];
    }),
  ]),
);
writeFileSync("public/examples.json", JSON.stringify(examples) + "\n");
console.log(JSON.stringify(summary(), null, 1));
