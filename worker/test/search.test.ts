import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { getPlatformProxy } from "wrangler";
import app from "../src/index";
import { DAILY_CAP } from "../src/quota";
import { ftsQuery, merge, normalise, preferState } from "../src/search";

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
let allowed = true;
let nearest: string[] | Error = [];
const fakes = {
  AI: { run: async () => ({ data: [[1, 0]] }) },
  VECTORS: {
    query: async () => {
      if (nearest instanceof Error) throw nearest;
      return { matches: nearest.map((id) => ({ id, score: 1 })) };
    },
  },
};
const env = () => ({ ...proxy.env, ...fakes, VISITOR_LIMIT: { limit: async () => ({ success: allowed }) } }) as unknown as Env;

const ask = (input: unknown) =>
  app.request(
    "/api/search",
    { method: "POST", body: JSON.stringify({ input }), headers: { "Content-Type": "application/json" } },
    env(),
  );

beforeAll(async () => {
  proxy = await getPlatformProxy<Env>({ remoteBindings: false });
});
beforeEach(async () => {
  allowed = true;
  nearest = [];
  await proxy.env.DB.exec("DELETE FROM usage");
});
afterAll(async () => {
  await proxy.env.DB.exec("DELETE FROM usage");
  await proxy.dispose();
});

describe("query clean-up", () => {
  test("matches ingest/text.py: hidden joiner removed, local digits become 0-9", () => {
    expect(normalise("છોડ્\u200cયાનું ૧૨૫૦ १८")).toBe("છોડ્યાનું 1250 18");
  });

  test("search operators typed by a visitor are only words", () => {
    expect(ftsQuery('pension" OR name:* NEAR(')).toBe('"pension" OR "OR" OR "name" OR "NEAR"');
  });

  test("nothing searchable gives an empty query", () => {
    expect(ftsQuery("?! ...")).toBe("");
  });
});

describe("merge", () => {
  test("a passage high in both lists beats one that tops a single list", () => {
    // b: 1/62 + 1/61   a: 1/61 + 1/63   c: 1/62   d: 1/63
    expect(merge([["a", "b", "d"], ["b", "c", "a"]]).map(({ id }) => id)).toEqual(["b", "a", "c", "d"]);
    expect(merge([["a"], ["a"]])[0]!.score).toBeCloseTo(2 / 61);
  });

  test("an empty list changes nothing", () => {
    expect(merge([[], ["x", "y"]]).map(({ id }) => id)).toEqual(["x", "y"]);
  });
});

describe("a state named in the question", () => {
  const states = new Map([["p1", "Punjab"], ["c1", "Central"], ["g1", "Gujarat"], ["c2", "Central"]]);
  const ids = [...states.keys()];

  test.each(["widow pension in Gujarat", "ગુજરાતમાં વિધવા પેન્શન", "गुजरात में विधवा पेंशन"])("%s", (question) => {
    expect(preferState(ids, states, question)).toEqual(["g1", "c1", "c2"]);
  });

  test("no state named changes nothing", () => {
    expect(preferState(ids, states, "widow pension")).toEqual(ids);
  });
});

describe("POST /api/search", () => {
  test("finds the right scheme with its link and date", async () => {
    const body = await (await ask("widow pension Gujarat")).json<any>();
    expect(body.results[0].passage).toMatchObject({
      schemeId: "ganga-swarupa-pension",
      lang: "en",
      url: "https://www.myscheme.gov.in/schemes/gspsg",
      fetchedAt: "2026-12-24",
    });
    expect(body.results.length).toBeLessThanOrEqual(5);
  });

  test("finds a Gujarati word", async () => {
    const body = await (await ask("દીકરી")).json<any>();
    expect(body.results[0].passage.schemeId).toBe("vahli-dikri");
  });

  test("finds passages that match by meaning and share no word with the question", async () => {
    nearest = ["pm-kisan.en.benefits"];
    const body = await (await ask("किसानों को पैसा")).json<any>();
    expect(body.results.map((r: any) => r.passage.id)).toContain("pm-kisan.en.benefits");
  });

  test("word search still answers when meaning search is out of quota", async () => {
    nearest = new Error("quota used up");
    const body = await (await ask("Ganga Swarupa pension")).json<any>();
    expect(body.results[0].passage.schemeId).toBe("ganga-swarupa-pension");
  });

  test("never answers a Gujarat question with a Punjab scheme", async () => {
    nearest = ["ignwpsp.en.benefits", "ignwps.en.benefits", "ganga-swarupa-pension.en.benefits"];
    const body = await (await ask("How much is the widow pension in Gujarat?")).json<any>();
    expect(body.results[0].passage.schemeId).toBe("ganga-swarupa-pension");
    expect(body.results.map((r: any) => r.passage.state)).not.toContain("Punjab");
  });

  test("no match is an empty list, not an error", async () => {
    const response = await ask("zzzqqq");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ results: [] });
  });

  test.each([[""], ["?!"], [42], [undefined], ["x".repeat(301)]])("refuses bad input %j", async (input) => {
    const response = await ask(input);
    expect(response.status).toBe(400);
    expect(await response.json()).toHaveProperty("message");
  });

  test("a visitor over the limit is asked to wait", async () => {
    allowed = false;
    const response = await ask("pension");
    expect(response.status).toBe(429);
  });

  test("the daily cap stops everyone and stops counting", async () => {
    const today = new Date().toISOString().slice(0, 10);
    await proxy.env.DB.prepare("INSERT INTO usage VALUES (?, ?)").bind(today, DAILY_CAP - 1).run();
    expect((await ask("pension")).status).toBe(200);
    const response = await ask("pension");
    expect(response.status).toBe(503);
    expect((await response.json<any>()).message).toContain("myscheme.gov.in");
    expect(await proxy.env.DB.prepare("SELECT searches FROM usage").first("searches")).toBe(DAILY_CAP);
  });
});

test("GET /health reads D1", async () => {
  const response = await app.request("/health", {}, env());
  expect(await response.json()).toEqual({ ok: true });
});
