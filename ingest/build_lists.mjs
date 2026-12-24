/**
 * Turns the official lists (data/lists/, from fetch_official.mjs) into what the site needs:
 *
 *   public/list/<language>/<state>.json   [id, name, topic numbers] for the step pages
 *   public/states.js                      states with their names and number of schemes
 *   worker/src/states.json                state names, to notice a state in a question
 *   data/seed.sql                         the live scheme table
 *   data/scheme-texts.json                what eval/embed.ts turns into vectors
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { normalise, vectorId } from "../worker/src/search.ts";
import { LANGUAGES } from "../worker/src/languages.ts";
import { TOPICS, topicsOf } from "./topics.mjs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const LANGS = Object.keys(LANGUAGES);
const lists = Object.fromEntries(LANGS.map((lang) => [lang, new Map(read(`data/lists/${lang}.json`).map((s) => [s.slug, s]))]));
const schemes = [...lists.en.values()].filter((s) => /^[\w.-]{1,100}$/.test(s.slug) && s.beneficiaryState?.length);
const stateNames = read("data/lists/states.json");
const key = (state) => (state === "All" ? "india" : state.toLowerCase().replace(/[^a-z]+/g, "-"));
const nameIn = (lang, s) => (lists[lang].get(s.slug)?.schemeName ?? s.schemeName).replace(/\s+/g, " ").trim();

const states = [...new Set(schemes.flatMap((s) => s.beneficiaryState))].filter((s) => s !== "All").sort();
rmSync("public/list", { recursive: true, force: true });
for (const lang of LANGS) {
  mkdirSync(`public/list/${lang}`, { recursive: true });
  for (const state of ["All", ...states]) {
    const rows = schemes
      .filter((s) => s.beneficiaryState.includes(state))
      .map((s) => [s.slug, nameIn(lang, s), topicsOf(s).map((topic) => TOPICS.indexOf(topic))])
      .sort((a, b) => a[1].localeCompare(b[1], lang));
    writeFileSync(`public/list/${lang}/${key(state)}.json`, JSON.stringify(rows) + "\n");
  }
}

const cards = states.map((state) => ({
  key: key(state),
  state,
  count: schemes.filter((s) => s.beneficiaryState.includes(state)).length,
  name: { en: state, ...stateNames[state] },
}));
const total = schemes.length;
const updated = new Date().toISOString().slice(0, 10);
writeFileSync(
  "public/states.js",
  `// Written by ingest/build_lists.mjs from the official list.\nexport const TOTAL = ${total};\nexport const UPDATED = "${updated}";\n` +
    `export const TOPICS = ${JSON.stringify(TOPICS)};\nexport const STATES = ${JSON.stringify(cards, null, 1)};\n`,
);
writeFileSync(
  "worker/src/states.json",
  JSON.stringify(Object.fromEntries(cards.map(({ state, name }) => [state, [...new Set(Object.values(name))]])), null, 1) + "\n",
);

const quote = (text) => `'${text.replaceAll("'", "''")}'`;
const rows = schemes.flatMap((s) => {
  const names = [...new Set(LANGS.map((lang) => nameIn(lang, s)))].join(" / ");
  const summary = [s.briefDescription, ...(s.tags ?? [])].filter(Boolean).join(" ");
  return [
    `INSERT INTO schemes VALUES (${[s.slug, vectorId(s.slug), s.schemeName.trim(), s.beneficiaryState.join("|")].map(quote).join(", ")});`,
    `INSERT INTO schemes_fts VALUES (${[s.slug, normalise(names), normalise(summary)].map(quote).join(", ")});`,
  ];
});
writeFileSync("data/seed.sql", readFileSync("worker/schema.sql", "utf8") + rows.join("\n") + "\n");

const texts = schemes.map((s) => {
  const place = s.beneficiaryState.map((state) => (state === "All" ? "All India" : [state, stateNames[state]?.hi].filter(Boolean).join(" "))).join(", ");
  const names = [...new Set(["en", "hi", "gu"].map((lang) => nameIn(lang, s)))].join(" / ");
  return { id: s.slug, text: `${names} (${place})\n${s.briefDescription ?? ""}\n${(s.tags ?? []).join(", ")}`.slice(0, 1200) };
});
writeFileSync("data/scheme-texts.json", JSON.stringify(texts));
console.log(`${total} schemes, ${states.length} states and union territories`);
