import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { underDailyCap } from "./quota";
import { ftsQuery, search } from "./search";

const MAX_INPUT = 300;
const ELSEWHERE = "You can still search on https://www.myscheme.gov.in/search";

const app = new Hono<{ Bindings: Env }>();

app.get("/health", async (c) => {
  await c.env.DB.prepare("SELECT id FROM passages LIMIT 1").first();
  return c.json({ ok: true });
});

// POST, so that what people type never appears in web addresses or request logs.
app.post("/api/search", bodyLimit({ maxSize: 4096 }), async (c) => {
  const body = await c.req.json<{ input?: unknown }>().catch(() => null);
  const input = body?.input;
  if (typeof input !== "string" || input.length > MAX_INPUT) {
    return c.json({ message: `Type a question of up to ${MAX_INPUT} characters.` }, 400);
  }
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

app.notFound((c) => c.json({ message: "Nothing here." }, 404));

app.onError((error, c) => {
  console.error(JSON.stringify({ path: c.req.path, error: error.message }));
  return c.json({ message: `Search is not working right now. ${ELSEWHERE}` }, 503);
});

export default app;
