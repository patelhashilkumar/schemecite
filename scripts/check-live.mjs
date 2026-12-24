// Quick check of a deployed site. Costs no Neurons. Usage: npm run check:live [-- https://address]
const base = process.argv[2] ?? "https://schemecite.your-people.workers.dev";
const get = (path) => fetch(base + path);
const json = async (path) => (await get(path)).json();
const post = (body) => fetch(`${base}/api/ask`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const page = await get("/");
const hindi = await json("/api/scheme/pmjjby?lang=hi");
const examples = await json("/examples.json");
const checks = {
  "page loads": page.ok && (await page.text()).includes("SchemeCite"),
  "security header is on": (page.headers.get("content-security-policy") ?? "").includes("default-src 'none'"),
  "pictures and fonts load": (await get("/art/farming.svg")).ok && (await get("/fonts/baloo-tamil.woff2")).ok,
  "database answers": (await json("/health")).ok === true,
  "every language has its text and lists": (
    await Promise.all("en hi gu mr bn ta te kn ml pa or as ur".split(" ").flatMap((l) => [`/text/${l}.json`, `/list/${l}/gujarat.json`, `/list/${l}/india.json`]).map(get))
  ).every((reply) => reply.ok),
  "official text comes in Hindi": hindi.passages?.some((p) => /[\u0900-\u097F]{3}/.test(p.text)),
  "a wrong amount in a translation is not shown": !JSON.stringify(hindi).includes("4336") && JSON.stringify(hindi).includes("436"),
  "an unknown scheme is not found": (await get("/api/scheme/no-such-scheme?lang=en")).status === 404,
  "empty question is refused politely": (await post({ input: "", lang: "en" })).status === 400,
  "saved examples are there": Object.values(examples).flat().length >= 30,
};
for (const [name, passed] of Object.entries(checks)) console.log(passed ? "ok  " : "FAIL", name);
process.exit(Object.values(checks).every(Boolean) ? 0 : 1);
