// Quick check of a deployed site. Usage: npm run check:live [-- https://address]
const base = process.argv[2] ?? "https://schemecite.your-people.workers.dev";
const ask = async (input) => {
  const options = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input }) };
  return (await fetch(`${base}/api/search`, options)).json();
};
const page = await fetch(base);
const checks = {
  "page loads": page.ok && (await page.text()).includes("SchemeCite"),
  "step pages have their data": Object.keys(await (await fetch(`${base}/data/schemes.json`)).json()).length === 7,
  "pictures and fonts load": (await fetch(`${base}/art/pm-kisan.svg`)).ok && (await fetch(`${base}/fonts/baloo-gujarati.woff2`)).ok,
  "security header is on": (page.headers.get("content-security-policy") ?? "").includes("default-src 'none'"),
  "database answers": (await (await fetch(`${base}/health`)).json()).ok === true,
  "search finds the widow pension": (await ask("widow pension Gujarat")).results?.[0]?.passage.schemeId === "ganga-swarupa-pension",
  "only cleared text is public": (await ask("વિધવા")).results?.length === 0 && (await ask("दुर्घटना")).results?.length === 0,
};
for (const [name, passed] of Object.entries(checks)) console.log(passed ? "ok  " : "FAIL", name);
process.exit(Object.values(checks).every(Boolean) ? 0 : 1);
