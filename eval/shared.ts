import { readFileSync } from "node:fs";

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
export const percent = (part: number, all: number) => (all ? Math.round((1000 * part) / all) / 10 : null);
export const median = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? null;
