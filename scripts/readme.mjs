// Fills the tables in README.md from results/*.json, so that no number in it is typed by hand. Usage: npm run readme
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const read = (name) => (existsSync(`results/${name}.json`) ? JSON.parse(readFileSync(`results/${name}.json`, "utf8")) : null);
const [schemes, fresh, main, answers, visual, hand] = ["schemes", "retrieval-fresh", "retrieval", "answers", "visual", "hand-check"].map(read);
const of = (part, all) => (all ? `${part ?? 0} of ${all}` : "not measured");
const row = (...cells) => `| ${cells.join(" | ")} |`;
const three = ["en", "hi", "gu"];
const out = [];

out.push("| Measure | English | Hindi | Gujarati |", "| --- | --- | --- | --- |");
const s = answers?.summary.languages;
const f = schemes?.fresh;
out.push(row(`Right scheme among the six read, out of all ${schemes?.total.toLocaleString("en") ?? ""} schemes (fresh questions)`, ...three.map((l) => of(f?.rightSchemeRead.both[l], f?.asked[l]))));
out.push(row("Right passage in the first five, 97 schemes (fresh questions)", ...three.map((l) => of(fresh?.top5.vector[l], fresh?.asked[l]))));
out.push(row("Answer has the right number", ...three.map((l) => of(s?.[l].rightNumber, s?.[l].ofNumberQuestions))));
out.push(row("Trick questions refused", ...three.map((l) => of(s?.[l].trickRefused, s?.[l].ofTrick))));
out.push(row("Claims supported, checked by hand", ...three.map((l) => (hand ? of(hand[l].supported, hand[l].claims) : "not checked yet"))));
out.push("");
if (answers) {
  const other = s.other;
  out.push(`Middle (median) time for a new answer: **${answers.summary.medianSeconds.toFixed(1)} s**, measured from a laptop. Middle cost of the answer model: **${answers.summary.medianNeurons} Neurons**. Scoring the passages costs more than that and was not counted in this run.`);
  out.push(`One question was also asked in each of the other ten languages: **${of(other.rightNumber, other.ofNumberQuestions)}** had the right amount.`);
}
out.push("", `"Fresh" questions are about schemes that the search settings were never chosen with. I wrote all the test`, "questions with an AI assistant, and a person still has to check the Hindi and Gujarati ones.", "");
if (main) {
  out.push("**Which search won?** Right passage in the first five, 40 questions per language on 97 schemes:", "", "| Method | English | Hindi | Gujarati | Hindi in English letters |", "| --- | --- | --- | --- | --- |");
  const names = { keyword: "Words only", vector: "**Meaning only (used)**", merged: "Both, merged", "merged+reranker": "Both, merged, then reranked" };
  for (const [key, name] of Object.entries(names)) out.push(row(name, ...[...three, "hi-latn"].map((l) => of(main.top5[key][l], main.asked[l]))));
  out.push("", "These questions were used to improve the search, so this table compares methods; it does not predict accuracy.", "The site rewrites Hindi in English letters to Hindi script before searching.", "");
}
if (visual) {
  const cells = (r) => [of(r.top1, visual.questions), of(r.top5, visual.questions), `${Math.round(r.bytesPerPage / 1024)} KB`, `${r.secondsPerPage} s`];
  const wins = visual.visual.top1 > visual.text.top1 + 4;
  out.push(`**Can a model search pictures of pages instead of text?** ${visual.pages} pages with tables and forms from the Mission Shakti guidelines, one question each:`, "", "| Method | First hit is right | In the first five | Index per page | Time per page |", "| --- | --- | --- | --- | --- |");
  out.push(row(`Text: ${visual.text.model}`, ...cells(visual.text)), row(`Picture: ${visual.visual.model}, on a laptop processor`, ...cells(visual.visual)));
  out.push("", wins ? "The picture model wins clearly here, but it needs a server of its own, which is not free, so the site uses text." : "The picture model did not win clearly, so the site uses text.", "");
}

const readme = readFileSync("README.md", "utf8");
const marked = /(<!-- results:[^>]*-->\n)[\s\S]*?(<!-- \/results -->)/;
writeFileSync("README.md", readme.replace(marked, (_, start, end) => `${start}${out.join("\n").trim()}\n${end}`));
console.log(out.join("\n"));
