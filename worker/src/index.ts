import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { ask, savedAnswer } from "./ask";
import { LANGUAGES, type PageLanguage } from "./languages";
import { hidePersonal } from "./privacy";
import { reserveNeurons, settleNeurons, underDailyCap, visitorMayAsk } from "./quota";
import { ftsQuery, keywordIds, passagesById, search } from "./search";

const MAX_INPUT = 300;
const isShortText = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_INPUT;
const isOptionalId = (value: unknown): value is string | undefined =>
  value === undefined || (typeof value === "string" && /^[\w-]{1,40}$/.test(value));
const ELSEWHERE = "You can still search on https://www.myscheme.gov.in/search";

const app = new Hono<{ Bindings: Env }>();

app.get("/health", async (c) => {
  await c.env.DB.prepare("SELECT id FROM passages LIMIT 1").first();
  return c.json({ ok: true });
});

// POST, so that what people type never appears in web addresses or request logs.
app.post("/api/search", bodyLimit({ maxSize: 4096 }), async (c) => {
  const body = await c.req.json<{ input?: unknown }>().catch(() => null);
  if (!isShortText(body?.input)) {
    return c.json({ message: `Type a question of up to ${MAX_INPUT} characters.` }, 400);
  }
  const input = hidePersonal(body.input);
  if (!ftsQuery(input)) return c.json({ message: "Type at least one word to search for." }, 400);

  const visitor = c.req.header("CF-Connecting-IP") ?? "unknown";
  if (!(await c.env.VISITOR_LIMIT.limit({ key: visitor })).success) {
    return c.json({ message: "That was a lot of searches. Please wait a minute and try again." }, 429);
  }
  if (!(await underDailyCap(c.env.DB))) {
    return c.json({ message: `Today's free search limit is used up. It resets at 5:30 am IST. ${ELSEWHERE}` }, 503);
  }
  const results = (await search(c.env, input)).map((passage) => ({ passage }));
  return c.json({ results });
});

/** Answers from the official passages, or says that they hold no answer. Never an error page: see `reason`. */
app.post("/api/ask", bodyLimit({ maxSize: 4096 }), async (c) => {
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  const lang = (Object.keys(LANGUAGES) as PageLanguage[]).find((code) => code === body?.lang);
  if (!isShortText(body?.input) || !ftsQuery(body.input) || !lang || !isOptionalId(body.scheme) || !isOptionalId(body.section)) {
    return c.json({ message: `Type a question of up to ${MAX_INPUT} characters.` }, 400);
  }
  const question = { input: hidePersonal(body.input), lang, scheme: body.scheme, section: body.section };
  const saved = await savedAnswer(c.env, question);
  if (saved) return c.json(saved);

  const visitor = c.req.header("CF-Connecting-IP") ?? "unknown";
  if (!(await c.env.VISITOR_LIMIT.limit({ key: visitor })).success) return c.json({ reason: "wait", passages: [] }, 429);
  // No answer is possible now, so show what word search finds. It uses no model.
  const passagesOnly = async (reason: string) => ({
    reason,
    passages: await passagesById(c.env.DB, await keywordIds(c.env.DB, question.input, 3)),
  });
  if (!(await visitorMayAsk(c.env.DB, visitor))) return c.json(await passagesOnly("visitor"), 429);
  if (!(await underDailyCap(c.env.DB)) || !(await reserveNeurons(c.env.DB))) return c.json(await passagesOnly("budget"), 503);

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
