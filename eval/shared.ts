import { readFileSync } from "node:fs";
import type { Answer } from "../worker/src/ask.ts";

export interface Question {
  id: string;
  lang: string;
  question: string;
  schemeId: string | null;
  fact: string | null;
}
/** The questions name schemes by our first short ids. The live site uses the ids of the official addresses. */
const slugs = new Map(
  (JSON.parse(readFileSync("ingest/sources.json", "utf8")) as { schemeId: string; url: string }[]).map((s) => [s.schemeId, s.url.split("/").pop()!]),
);
export const readQuestions = (file: string): Question[] =>
  readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line)).map((q) => ({ ...q, schemeId: q.schemeId && slugs.get(q.schemeId)! }));

export const factOf = ({ fact }: Question) => new RegExp(fact!.replace("(?i)", ""), fact!.startsWith("(?i)") ? "i" : "");
export const median = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? null;

export interface SavedAnswer {
  id: string;
  lang: string;
  question: string;
  trick: boolean;
  schemeId: string | null;
  answer: Answer;
}
/** What must be in a right answer. Yes/no questions need a hand check, so they have no rule here. */
const RIGHT: Record<string, RegExp> = {
  "kisan-amount": /\b6000\b/,
  "widow-gujarat": /\b1250\b/,
  "house-village": /\b120000\b/,
  "pmsby-premium": /\b20\b/,
  "solar-subsidy": /\b78000\b/,
  "apy-age": /\b40\b/,
  "ration-free": /\b5\b/,
  "pragati-amount": /\b50000\b/,
  "matru-age": /\b19\b/,
  breadwinner: /\b20000\b/,
};
const rule = ({ id }: SavedAnswer) => RIGHT[id.split(".")[0]!];
/** Right means the right amount, cited from the right scheme. Null if there is no rule for this question. */
export const isRight = (row: SavedAnswer): boolean | null => {
  if (row.trick) return row.answer.refused;
  const right = rule(row)?.test(row.answer.output.replaceAll(",", ""));
  return right === undefined ? null : right && row.answer.passages.some(({ schemeId }) => schemeId === row.schemeId);
};

export function score(rows: SavedAnswer[]) {
  const languages = Object.fromEntries(
    ["en", "hi", "gu", "other"].map((lang) => {
      const own = rows.filter((r) => (lang === "other" ? !["en", "hi", "gu"].includes(r.lang) : r.lang === lang));
      const real = own.filter((r) => !r.trick);
      const trick = own.filter((r) => r.trick);
      const ruled = real.filter((r) => isRight(r) !== null);
      return [
        lang,
        {
          rightNumber: ruled.filter(isRight).length, ofNumberQuestions: ruled.length,
          answered: real.filter((r) => !r.answer.refused).length, ofQuestions: real.length,
          trickRefused: trick.filter(isRight).length, ofTrick: trick.length,
        },
      ];
    }),
  );
  return { languages };
}
