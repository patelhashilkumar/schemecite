/**
 * Ranks the same 40 pages by their text with bge-m3, the model of the live site, and compares with visual.json.
 * The text is what Tesseract reads from a picture of the page, as with a scan. About 40 Neurons.
 *
 *   python experiments/visual/ocr.py && uv run experiments/visual/visual.py && node experiments/visual/text.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { embed } from "../../worker/src/search.ts";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const questions: { page: number; question: string }[] = read("experiments/visual/questions.json");
const texts: Record<string, string> = read("data/visual/ocr.json");
const visual = read("data/visual/visual.json");
const pages = questions.map(({ page }) => page);

const { env, dispose } = await getPlatformProxy<Env>();
const unit = (v: number[]) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const start = Date.now();
const pageVectors = (await embed(env.AI, pages.map((page) => texts[page]!))).map(unit);
const secondsPerPage = (Date.now() - start) / 1000 / pages.length;
const asked = Date.now();
const rankings: number[][] = [];
for (const { question } of questions) {
  const [q] = (await embed(env.AI, [question])).map(unit);
  const score = pageVectors.map((v) => v.reduce((sum, x, i) => sum + x * q![i]!, 0));
  rankings.push(pages.map((_, i) => i).sort((a, b) => score[b]! - score[a]!).map((i) => pages[i]!));
}
await dispose();
const hits = (list: number[][], k: number) => list.filter((ranked, i) => ranked.slice(0, k).includes(pages[i]!)).length;
const report = {
  date: new Date().toISOString(), pages: pages.length, questions: questions.length,
  text: { model: "Tesseract + bge-m3", top1: hits(rankings, 1), top5: hits(rankings, 5), bytesPerPage: 1024 * 4, secondsPerPage: Number(secondsPerPage.toFixed(3)), secondsPerQuestion: Number(((Date.now() - asked) / 1000 / questions.length).toFixed(3)) },
  visual: { model: visual.model, top1: hits(visual.rankings, 1), top5: hits(visual.rankings, 5), bytesPerPage: visual.bytesPerPage, secondsPerPage: visual.secondsPerPage, secondsPerQuestion: visual.secondsPerQuestion },
};
mkdirSync("results", { recursive: true });
writeFileSync("results/visual.json", JSON.stringify(report, null, 1) + "\n");
console.log(report);
