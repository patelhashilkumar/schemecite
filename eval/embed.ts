/** Turns every scheme's names, summary and tags into a vector: data/scheme-vectors.ndjson. About 1,000 Neurons once. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { DIMENSIONS, embed, vectorId } from "../worker/src/search.ts";

const OUT = "data/scheme-vectors.ndjson";
const texts: { id: string; text: string }[] = JSON.parse(readFileSync("data/scheme-texts.json", "utf8"));
const lines = existsSync(OUT) ? readFileSync(OUT, "utf8").split("\n").filter(Boolean) : [];
const done = new Set(lines.map((line) => JSON.parse(line).id));
const missing = texts.filter(({ id }) => !done.has(vectorId(id)));

const { env, dispose } = await getPlatformProxy<Env>();
for (let i = 0; i < missing.length; i += 50) {
  const batch = missing.slice(i, i + 50);
  const vectors = await embed(env.AI, batch.map(({ text }) => text));
  vectors.forEach((v, j) => {
    lines.push(JSON.stringify({ id: vectorId(batch[j]!.id), values: v.slice(0, DIMENSIONS).map((n) => Number(n.toFixed(5))) }));
  });
  writeFileSync(OUT, lines.join("\n") + "\n");
  if (i % 500 === 0) console.log(`${i + batch.length} of ${missing.length}`);
}
await dispose();
console.log("finished", lines.length);
