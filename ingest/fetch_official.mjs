/**
 * Saves the official list of every scheme on myscheme.gov.in, in every language of the page.
 *
 *   node ingest/fetch_official.mjs
 *
 * These are the same requests that the government's own search page makes. robots.txt allows them. One request at a
 * time with a pause; finished files are kept, so it can be stopped and started again.
 * Output: data/lists/<language>.json and data/lists/states.json (not in git).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = "https://www.myscheme.gov.in/api/apisetu";
const LANGS = ["en", "hi", "gu", "mr", "bn", "ta", "te", "kn", "ml", "pa", "or", "as", "ur"];
const PAUSE = 400;

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    await new Promise((done) => setTimeout(done, PAUSE * attempt ** 2));
    const reply = await fetch(BASE + path, {
      headers: { "User-Agent": "SchemeCite student project" },
      signal: AbortSignal.timeout(30_000),
    }).catch((error) => ({ ok: false, status: error.name }));
    if (reply.ok) return (await reply.json()).data;
    if (reply.status === 403 || reply.status === 429) throw new Error(`the site asked us to stop: ${reply.status}`);
    if (attempt === 5) throw new Error(`${path}: ${reply.status}`);
  }
}

mkdirSync("data/lists", { recursive: true });
for (const lang of LANGS) {
  const file = `data/lists/${lang}.json`;
  if (existsSync(file)) continue;
  const items = new Map();
  for (let from = 0, total = 1; from < total; from += 100) {
    const { hits } = await get(`/search/schemes?lang=${lang}&q=%5B%5D&keyword=&sort=schemename-asc&from=${from}&size=100`);
    total = hits.page.total;
    for (const { fields } of hits.items) items.set(fields.slug, fields);
  }
  writeFileSync(file, JSON.stringify([...items.values()]));
  console.log(new Date().toISOString(), lang, items.size);
}

// State names in each language, from one scheme of each state.
const english = JSON.parse(readFileSync("data/lists/en.json", "utf8"));
const file = "data/lists/states.json";
const names = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const states = [...new Set(english.flatMap((s) => (s.beneficiaryState.length === 1 ? s.beneficiaryState : [])))];
for (const lang of LANGS.slice(1)) {
  const known = new Set(JSON.parse(readFileSync(`data/lists/${lang}.json`, "utf8")).map((s) => s.slug));
  for (const state of states.filter((s) => s !== "All")) {
    if (names[state]?.[lang]) continue;
    const example = english.find((s) => s.beneficiaryState.length === 1 && s.beneficiaryState[0] === state && known.has(s.slug));
    if (!example) continue;
    const scheme = await get(`/schemes?slug=${example.slug}&lang=${lang}`).catch(() => null);
    const label = scheme?.[lang]?.eligibilityCriteria?.beneficiaryState?.[0]?.label;
    if (label) (names[state] ??= {})[lang] = label;
  }
  writeFileSync(file, JSON.stringify(names, null, 1));
  console.log(new Date().toISOString(), "states", lang);
}
console.log("finished");
