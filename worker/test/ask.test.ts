import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../src/index";
import { openDatabase } from "./database";
import { NEURON_CAP, QUESTIONS_PER_DAY, RESERVED } from "../src/quota";

let proxy: Awaited<ReturnType<typeof openDatabase>>["proxy"];
let reset: () => Promise<void>;
let replies: unknown[] = [];
let modelCalls: string[] = [];
const PENSION = "gspsg.en.benefits";
const GOOD = [
  { claims: [{ text: "Gujarat gives ₹1,250 a month.", sources: [1] }] },
  { verdicts: [{ claim: 1, supported: true }] },
];

const env = () =>
  ({
    ...proxy.env,
    VISITOR_LIMIT: { limit: async () => ({ success: true }) },
    PAGE_LIMIT: { limit: async () => ({ success: true }) },
    VECTORS: { query: async () => ({ matches: [{ id: "gspsg", score: 1 }, { id: "ignwps", score: 0.9 }] }) },
    AI: {
      run: async (model: string, input: any) => {
        // The Gujarat pension is the closest passage.
        if (input.contexts) return { response: input.contexts.map(({ text }: { text: string }, id: number) => ({ id, score: Number(text.startsWith("Ganga")) - id / 100 })) };
        if (model.includes("bge")) return { data: [new Array(1024).fill(0.1)] };
        modelCalls.push(JSON.stringify(input));
        const reply = replies.shift();
        if (reply instanceof Error) throw reply;
        return { choices: [{ message: { content: JSON.stringify(reply) } }], usage: { neurons: 20 } };
      },
    },
  }) as unknown as Env;

const ask = async (body: object, ip = "1.1.1.1") => {
  const response = await app.request(
    "/api/ask",
    { method: "POST", body: JSON.stringify(body), headers: { "CF-Connecting-IP": ip } },
    env(),
  );
  return { status: response.status, body: await response.json<any>() };
};
const spent = () => proxy.env.DB.prepare("SELECT neurons FROM spend").first("neurons");

beforeAll(async () => {
  ({ proxy, reset } = await openDatabase());
});
beforeEach(async () => {
  replies = structuredClone(GOOD);
  modelCalls = [];
  await reset();
});
afterEach(() => vi.unstubAllGlobals());
afterAll(() => proxy.dispose());

test("answers with numbered claims and the passages they came from", async () => {
  const { status, body } = await ask({ input: "How much is the widow pension in Gujarat?", lang: "en" });
  expect(status).toBe(200);
  expect(body).toMatchObject({
    output: "Gujarat gives ₹1,250 a month.",
    refused: false,
    claims: [{ text: "Gujarat gives ₹1,250 a month.", passageIds: [PENSION] }],
  });
  expect(body.passages.map((p: any) => p.id)).toEqual([PENSION]);
  expect(body.passages[0].url).toBe("https://www.myscheme.gov.in/schemes/gspsg");
  expect(await spent()).toBe(40);
});

test("nothing supported means a refusal that shows the nearest passages, not a guess", async () => {
  replies = [{ claims: [{ text: "₹5,000 a month.", sources: [1] }] }];
  const { body } = await ask({ input: "How much is the widow pension in Gujarat?", lang: "gu" });
  expect(body).toMatchObject({ refused: true, claims: [], output: "" });
  expect(body.passages.length).toBeGreaterThan(0);
});

test("the same question again costs nothing and does not use up the visitor's questions", async () => {
  await ask({ input: "How much is the widow pension in Gujarat?", lang: "en" });
  const { body } = await ask({ input: "  how much is the WIDOW pension in gujarat ", lang: "en" });
  expect(body.output).toBe("Gujarat gives ₹1,250 a month.");
  expect(modelCalls.length).toBe(2);
  expect(await proxy.env.DB.prepare("SELECT asked FROM visits").first("asked")).toBe(1);
});

test("personal numbers never reach the model or the database", async () => {
  await ask({ input: "aadhaar 1234 5678 9012 how much is the pension", lang: "en" });
  expect(modelCalls.join()).not.toMatch(/5678/);
  const { results } = await proxy.env.DB.prepare("SELECT * FROM answers, visits, spend").all();
  expect(JSON.stringify(results)).not.toMatch(/5678|1\.1\.1\.1|how much/);
});

test("Hindi in English letters is rewritten before searching", async () => {
  // Too few passages to need scoring: the two of the all-India pension come first, then Gujarat's.
  replies = [{ hindi: "विधवा पेंशन कैसे मिलेगी" }, { claims: [{ text: "Gujarat gives ₹1,250 a month.", sources: [3] }] }, structuredClone(GOOD[1])];
  const { body } = await ask({ input: "vidhva pension kaise milegi", lang: "en" });
  expect(body.refused).toBe(false);
  expect(modelCalls[1]).toContain("विधवा पेंशन कैसे मिलेगी");
});

test("a question about one scheme uses that scheme's own passages", async () => {
  await ask({ input: "What will I get?", lang: "hi", scheme: "pm-kisan", section: "benefits" });
  expect(modelCalls[0]).toContain("6000");
  expect(modelCalls[0]).not.toContain("1,250");
});

describe("limits", () => {
  test(`question ${QUESTIONS_PER_DAY + 1} from one visitor is declined, another visitor is fine`, async () => {
    for (let n = 1; n <= QUESTIONS_PER_DAY; n++) {
      replies = structuredClone(GOOD);
      expect((await ask({ input: `pension question number ${"x".repeat(n)}`, lang: "en" })).status).toBe(200);
    }
    const over = await ask({ input: "one more pension question", lang: "en" });
    expect(over.status).toBe(429);
    expect(over.body.passages[0].schemeId).toBeTruthy();
    replies = structuredClone(GOOD);
    expect((await ask({ input: "one more pension question", lang: "en" }, "2.2.2.2")).status).toBe(200);
  });

  test("at the daily Neuron cap there is no model call, only word search", async () => {
    await proxy.env.DB.prepare("INSERT INTO spend VALUES (date('now'), ?, 'salt')").bind(NEURON_CAP - RESERVED + 1).run();
    const { status, body } = await ask({ input: "Ganga Swarupa pension", lang: "en" });
    expect(status).toBe(503);
    expect(body.reason).toBe("budget");
    expect(body.passages.map((p: { schemeId: string }) => p.schemeId)).toContain("gspsg");
    expect(modelCalls).toEqual([]);
  });

  test("a model that is down gives word search, and the reserved Neurons come back", async () => {
    replies = [new Error("out of capacity")];
    const { status, body } = await ask({ input: "Ganga Swarupa pension", lang: "en" });
    expect(status).toBe(503);
    expect(body).toMatchObject({ reason: "model" });
    expect(body.passages.length).toBeGreaterThan(0);
    expect(await spent()).toBe(0);
  });

  test("yesterday's visitor codes are deleted", async () => {
    await proxy.env.DB.prepare("INSERT INTO visits VALUES ('2020-01-01', 'old', 3)").run();
    await ask({ input: "pension", lang: "en" });
    expect(await proxy.env.DB.prepare("SELECT COUNT(*) AS n FROM visits WHERE visitor = 'old'").first("n")).toBe(0);
  });
});

test.each([[{ input: "" }], [{ input: 5 }], [{ input: "x".repeat(301) }], [{ input: "pension", lang: "fr" }], [{ input: "a", lang: "en", scheme: 4 }]])(
  "refuses bad input %#",
  async (body) => {
    expect((await ask(body)).status).toBe(400);
  },
);

describe("GET /api/scheme", () => {
  const get = (path: string) => app.request(`/api/scheme/${path}`, {}, env());
  const fixture = JSON.parse(readFileSync("worker/test/fixtures/pmjjby.en.json", "utf8"));

  test("a saved page is served without asking the government site", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("must not be called")));
    expect(await (await get("gspsg?lang=gu")).json()).toMatchObject({ id: "gspsg", states: ["Gujarat"] });
  });

  test("a new page is read live, says who we are, and is then kept", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string, options: RequestInit) => {
      asked.push(url);
      expect(new Headers(options.headers).get("User-Agent")).toContain("SchemeCite");
      return Response.json({ data: url.includes("/documents") ? fixture.documents : url.includes("/faqs") ? fixture.faqs : fixture.scheme });
    });
    const page = await (await get("pmjjby?lang=en")).json<any>();
    expect(page.passages.find((p: any) => p.id === "pmjjby.en.benefits").text).toContain("₹ 436/-");
    expect(asked.length).toBe(3);
    await get("pmjjby?lang=en");
    expect(asked.length).toBe(3);
  });

  test("an old copy is shown when the government site is down", async () => {
    await proxy.env.DB.prepare("UPDATE official SET day = '2020-01-01'").run();
    vi.stubGlobal("fetch", async () => new Response("down", { status: 502 }));
    expect((await get("gspsg?lang=en")).status).toBe(200);
    expect((await get("pmjjby?lang=en")).status).toBe(503);
  });

  test.each(["nothing?lang=en", "gspsg?lang=xx", "gspsg", "..%2Fsecret?lang=en"])("%s is not found", async (path) => {
    expect((await get(path)).status).toBe(404);
  });
});
