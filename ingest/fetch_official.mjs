/**
 * Saves the official myScheme text of every public scheme, in every language of the page.
 *
 *   node ingest/fetch_official.mjs
 *
 * This is what myscheme.gov.in itself loads when a visitor changes the language. (Opening /hi/schemes/… directly
 * shows English paragraphs, which misled us once.) One request at a time with a pause, robots.txt allows it, and
 * files already saved are skipped, so it can be stopped and started again. Raw replies go to data/official/ (not in git).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = "https://www.myscheme.gov.in/api/apisetu/schemes";
const PAUSE = 400;
const LANGS = ["en", "hi", "gu", "mr", "bn", "ta", "te", "kn", "ml", "pa", "or", "as", "ur"];
const slugs = JSON.parse(readFileSync("ingest/sources.json", "utf8"))
  .filter((s) => s.publicReuse)
  .map((s) => ({ id: s.schemeId ?? s.id, slug: s.url.split("/").pop() }));

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    await new Promise((done) => setTimeout(done, PAUSE * attempt ** 2));
    const reply = await fetch(BASE + path, {
      headers: { "User-Agent": "SchemeCite student project (github.com/patelhashilkumar)" },
      signal: AbortSignal.timeout(20_000),
    }).catch((error) => ({ ok: false, status: error.name }));
    if (reply.ok) return (await reply.json()).data;
    if (reply.status === 403 || reply.status === 429) throw new Error(`the site asked us to stop: ${reply.status}`);
    if (attempt === 4) return { missing: String(reply.status) };
  }
}

let saved = 0;
for (const lang of LANGS) {
  mkdirSync(`data/official/${lang}`, { recursive: true });
  for (const { id, slug } of slugs) {
    const file = `data/official/${lang}/${id}.json`;
    if (existsSync(file)) continue;
    const scheme = await get(`?slug=${slug}&lang=${lang}`);
    const key = scheme?._id;
    const documents = key ? await get(`/${key}/documents?lang=${lang}`) : null;
    const faqs = key ? await get(`/${key}/faqs?lang=${lang}`) : null;
    writeFileSync(file, JSON.stringify({ scheme: scheme?.[lang], documents: documents?.[lang], faqs: faqs?.[lang] }));
    if (++saved % 20 === 0) console.log(new Date().toISOString(), lang, saved);
  }
}
console.log("finished", saved);
