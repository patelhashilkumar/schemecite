/**
 * Blocks a change that makes the saved answers worse. Calls no AI, so CI needs no keys and costs nothing.
 *
 *   npm run gate              compares results/answers.json with eval/baseline.json
 *   npm run gate -- --save    accepts the current answers as the new baseline
 *
 * After changing a prompt or the search: delete the rows to ask again from results/answers.json, run
 * `npm run eval:answers`, and commit the file.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { type SavedAnswer, isRight } from "./shared.ts";

if (!existsSync("results/answers.json")) {
  console.log("no saved answers yet: run npm run eval:answers");
  process.exit();
}
const { rows } = JSON.parse(readFileSync("results/answers.json", "utf8")) as { rows: SavedAnswer[] };
const now = Object.fromEntries(rows.flatMap((row) => (isRight(row) === null ? [] : [[row.id, isRight(row)]])));
if (process.argv.includes("--save")) {
  writeFileSync("eval/baseline.json", JSON.stringify(now, null, 1) + "\n");
  console.log(`saved ${Object.keys(now).length} results`);
  process.exit();
}
const before = JSON.parse(readFileSync("eval/baseline.json", "utf8")) as Record<string, boolean>;
const worse = Object.keys(before).filter((id) => before[id] && !now[id]); // also when the question was removed
const better = Object.keys(now).filter((id) => now[id] && before[id] === false);
console.log(`${Object.values(now).filter(Boolean).length} of ${Object.keys(now).length} right. Better: ${better.join(", ") || "none"}`);
if (worse.length) {
  console.error(`WORSE: ${worse.join(", ")}`);
  process.exit(1);
}
