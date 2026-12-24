import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { getPlatformProxy } from "wrangler";
import app from "../src/index";
import { NEURON_CAP, QUESTIONS_PER_DAY, RESERVED } from "../src/quota";

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
let replies: unknown[] = [];
let modelCalls: string[] = [];
const PENSION = "ganga-swarupa-pension.en.benefits";
const GOOD = [
  { claims: [{ text: "Gujarat gives ₹1,250 a month.", sources: [1] }] },
  { verdicts: [{ claim: 1, supported: true }] },
];

const env = () =>
  ({
    ...proxy.env,
    VISITOR_LIMIT: { limit: async () => ({ success: true }) },
    VECTORS: { query: async () => ({ matches: [{ id: PENSION, score: 1 }, { id: "ignwps.en.benefits", score: 0.9 }] }) },
    AI: {
      run: async (model: string, input: any) => {
        if (model.includes("bge")) return { data: [[1, 0]] };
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
const clean = () => proxy.env.DB.batch(["usage", "spend", "visits", "answers"].map((t) => proxy.env.DB.prepare(`DELETE FROM ${t}`)));
const spent = () => proxy.env.DB.prepare("SELECT neurons FROM spend").first("neurons");

beforeAll(async () => {
  proxy = await getPlatformProxy<Env>({ remoteBindings: false });
});
beforeEach(async () => {
  replies = structuredClone(GOOD);
  modelCalls = [];
  await clean();
});
afterAll(async () => {
  await clean();
  await proxy.dispose();
});

test("answers with numbered claims and the passages they came from", async () => {
  const { status, body } = await ask({ input: "How much is the widow pension?", lang: "en" });
  expect(status).toBe(200);
  expect(body).toMatchObject({
    output: "Gujarat gives ₹1,250 a month.",
    refused: false,
    claims: [{ text: "Gujarat gives ₹1,250 a month.", passageIds: [PENSION] }],
  });
  expect(body.passages.map((p: any) => p.id)).toEqual([PENSION]);
  expect(body.passages[0].url).toContain("myscheme.gov.in");
  expect(await spent()).toBe(40);
});

test("nothing supported means a refusal that shows the nearest passages, not a guess", async () => {
  replies = [{ claims: [{ text: "₹5,000 a month.", sources: [1] }] }];
  const { body } = await ask({ input: "How much is the widow pension?", lang: "gu" });
  expect(body).toMatchObject({ refused: true, claims: [], output: "" });
  expect(body.passages.length).toBeGreaterThan(0);
});

test("the same question again costs nothing and does not use up the visitor's questions", async () => {
  await ask({ input: "How much is the widow pension?", lang: "en" });
  const { body } = await ask({ input: "  how much is the WIDOW pension ", lang: "en" });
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
  replies = [{ hindi: "विधवा पेंशन कैसे मिलेगी" }, ...structuredClone(GOOD)];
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
    expect(body.passages[0].schemeId).toBe("ganga-swarupa-pension");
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
