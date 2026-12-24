/**
 * Asks the whole pipeline (search, answer, check) and scores it by rule.
 *
 *   npm run eval:answers
 *
 * 36 questions with a known answer and all 30 trick questions, in English, Hindi and Gujarati. About 50 Neurons each,
 * so answers are kept in results/answers.json and only missing ones are asked again. Also writes public/examples.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { type Answer, ask } from "../worker/src/ask.ts";
import { LANGUAGES, type PageLanguage } from "../worker/src/languages.ts";
import { hidePersonal } from "../worker/src/privacy.ts";
import { median, percent, readQuestions } from "./shared.ts";

/** Twelve facts, one per kind of question; the first ten are also the saved examples on the site. */
const FACTS = [
  "kisan-amount", "widow-gujarat", "house-village", "pmsby-premium", "solar-subsidy", "apy-age", "vendor-collateral",
  "ration-free", "pragati-amount", "matru-age", "kisan-tax", "breadwinner",
];
const OUT = "results/answers.json";
interface Row { id: string; lang: string; question: string; trick: boolean; neurons: number; ms: number; answer: Answer }
const saved: Row[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).rows : [];
const done = new Set(saved.map(({ id }) => id));
const all = readQuestions("eval/questions.jsonl");
const wanted = all.filter((q) => q.lang !== "hi-latn" && (!q.schemeId || FACTS.includes(q.id.split(".")[0]!)));
const extra = JSON.parse(readFileSync("eval/other-languages.json", "utf8")) as Record<string, string>;
for (const [lang, question] of Object.entries(extra)) wanted.push({ id: `kisan-amount.${lang}`, lang, question, schemeId: "pm-kisan", fact: "6000" });

const { env, dispose } = await getPlatformProxy<Env>({ persist: { path: ".wrangler/live/v3" } });
mkdirSync("results", { recursive: true });
const digits = (text: string) => text.replace(/[^\d%]/g, " ").replace(/(\d) (?=\d{2,3}\b)/g, "$1");
/** What must be in a right answer. Yes/no questions need a hand check, so they have no rule here. */
const RIGHT: Record<string, RegExp> = {
  "kisan-amount": /6000/, "widow-gujarat": /1250/, "house-village": /120000|12000/, "pmsby-premium": /\b20\b/, "solar-subsidy": /78000/,
  "apy-age": /\b40\b/, "ration-free": /\b5\b/, "pragati-amount": /50000/, "matru-age": /\b19\b/, breadwinner: /20000/,
};

const summary = () => {
  const main = saved.filter((r) => ["en", "hi", "gu"].includes(r.lang));
  const by = (lang: string) => {
    const rows = main.filter((r) => r.lang === lang);
    const real = rows.filter((r) => !r.trick);
    const ruled = real.filter((r) => RIGHT[r.id.split(".")[0]!]);
    return {
      answered: real.filter((r) => !r.answer.refused).length, ofQuestions: real.length,
      rightNumber: ruled.filter((r) => RIGHT[r.id.split(".")[0]!]!.test(digits(r.answer.output))).length, ofNumberQuestions: ruled.length,
      trickRefused: rows.filter((r) => r.trick && r.answer.refused).length, ofTrick: rows.filter((r) => r.trick).length,
    };
  };
  const languages = Object.fromEntries(["en", "hi", "gu"].map((lang) => [lang, by(lang)]));
  const others = saved.filter((r) => !["en", "hi", "gu"].includes(r.lang));
  return {
    languages,
    otherLanguages: { asked: others.length, rightNumber: others.filter((r) => /6000/.test(digits(r.answer.output))).length },
    medianSeconds: (median(saved.map((r) => r.ms)) ?? 0) / 1000,
    medianNeurons: median(saved.map((r) => r.neurons)),
    totalNeurons: Math.round(saved.reduce((sum, r) => sum + r.neurons, 0)),
    trickRefusedPercent: percent(main.filter((r) => r.trick && r.answer.refused).length, main.filter((r) => r.trick).length),
  };
};

for (const q of wanted.filter(({ id }) => !done.has(id))) {
  const cost = { neurons: 0 };
  const start = Date.now();
  try {
    const answer = await ask(env, { input: hidePersonal(q.question), lang: q.lang as PageLanguage }, cost);
    saved.push({ id: q.id, lang: q.lang, question: q.question, trick: !q.schemeId, neurons: Number(cost.neurons.toFixed(1)), ms: Date.now() - start, answer });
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
      return row && !row.answer.refused ? [{ input: row.question, ...row.answer }] : [];
    }),
  ]),
);
writeFileSync("public/examples.json", JSON.stringify(examples) + "\n");
console.log(JSON.stringify(summary(), null, 1));
