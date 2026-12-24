import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { ask, nearestByWords, savedAnswer } from "./ask.ts";
import { LANGUAGES, type PageLanguage } from "./languages.ts";
import { hidePersonal } from "./privacy.ts";
import { loadOfficial } from "./official.ts";
import { SEARCHES_PER_DAY, reserveNeurons, settleNeurons, underCap, visitorMayAsk } from "./quota.ts";
import { ftsQuery } from "./search.ts";
import stateNames from "./states.json" with { type: "json" };

const MAX_INPUT = 300;
const isShortText = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_INPUT;
const isId = (value: unknown): value is string => typeof value === "string" && /^[\w.-]{1,100}$/.test(value);
const isOptionalId = (value: unknown): value is string | undefined => value === undefined || isId(value);
const languageOf = (value: unknown) => (Object.keys(LANGUAGES) as PageLanguage[]).find((code) => code === value);
const ELSEWHERE = "You can still search on https://www.myscheme.gov.in/search";

const app = new Hono<{ Bindings: Env }>();

app.get("/health", async (c) => {
  await c.env.DB.prepare("SELECT id FROM schemes LIMIT 1").first();
  return c.json({ ok: true });
});

/** One scheme's official text in one language, with every number checked against the English page. */
app.get("/api/scheme/:id", async (c) => {
  const id = c.req.param("id");
  const lang = languageOf(c.req.query("lang"));
  if (!lang || !isId(id)) return c.json({ message: "No such scheme." }, 404);
  const visitor = c.req.header("CF-Connecting-IP") ?? "unknown";
  if (!(await c.env.PAGE_LIMIT.limit({ key: visitor })).success) return c.json({ message: "Please wait a minute." }, 429);
  const known = await c.env.DB.prepare("SELECT 1 FROM schemes WHERE id = ?").bind(id).first();
  const page = known && (await loadOfficial(c.env.DB, id, lang));
  if (!page) return c.json({ message: "No such scheme." }, 404);
  return c.json(page, 200, { "Cache-Control": "public, max-age=3600" });
});

// POST, so that what people type never appears in web addresses or request logs.
/** Answers from the official passages, or says that they hold no answer. Never an error page: see `reason`. */
app.post("/api/ask", bodyLimit({ maxSize: 4096 }), async (c) => {
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const lang = languageOf(body?.lang);
  const state = Object.keys(stateNames).find((name) => name === body?.state);
  if (!isShortText(body?.input) || !ftsQuery(body.input) || !lang || !isOptionalId(body.scheme) || !isOptionalId(body.section)) {
    return c.json({ message: `Type a question of up to ${MAX_INPUT} characters.` }, 400);
  }
  const question = { input: hidePersonal(body.input), lang, scheme: body.scheme, section: body.section, state };
  const saved = await savedAnswer(c.env, question);
  if (saved) return c.json(saved);

  const visitor = c.req.header("CF-Connecting-IP") ?? "unknown";
  if (!(await c.env.VISITOR_LIMIT.limit({ key: visitor })).success) return c.json({ reason: "wait", passages: [] }, 429);
  // No answer is possible now, so show what word search finds. It uses no model.
  const passagesOnly = async (reason: string) => ({
    reason,
    passages: await nearestByWords(c.env.DB, question),
  });
  if (!(await visitorMayAsk(c.env.DB, visitor))) return c.json(await passagesOnly("visitor"), 429);
  if (!(await underCap(c.env.DB, "search", SEARCHES_PER_DAY)) || !(await reserveNeurons(c.env.DB))) return c.json(await passagesOnly("budget"), 503);

  const cost = { neurons: 0 };
  try {
    return c.json(await ask(c.env, question, cost));
  } catch (error) {
    console.error(JSON.stringify({ path: c.req.path, error: (error as Error).message }));
    return c.json(await passagesOnly("model"), 503);
  } finally {
    await settleNeurons(c.env.DB, cost.neurons);
  }
});

app.notFound((c) => c.json({ message: "Nothing here." }, 404));

app.onError((error, c) => {
  console.error(JSON.stringify({ path: c.req.path, error: error.message }));
  return c.json({ message: `Search is not working right now. ${ELSEWHERE}` }, 503);
});

export default app;
