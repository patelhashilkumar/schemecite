import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { merge } from "../../eval/passages";
import { type Scheme, findSchemes, ftsQuery, normalise, preferState, search, statesNamed } from "../src/search";
import { LONG_ID, openDatabase } from "./database";

let database: Awaited<ReturnType<typeof openDatabase>>;
let nearest: string[] | Error = [];
let scores: { id: number; score: number }[] = [];
const env = () =>
  ({
    ...database.proxy.env,
    AI: { run: async (_: string, input: { text?: unknown }) => (input.text ? { data: [new Array(1024).fill(0.1)] } : { response: scores }) },
    VECTORS: {
      query: async (vector: number[]) => {
        if (nearest instanceof Error) throw nearest;
        expect(vector.length).toBe(900);
        return { matches: nearest.map((id) => ({ id, score: 1 })) };
      },
    },
  }) as unknown as Env;
const ids = (schemes: { id: string }[]) => schemes.map(({ id }) => id);

beforeAll(async () => {
  database = await openDatabase();
});
beforeEach(() => {
  nearest = [];
});
afterAll(() => database.proxy.dispose());

describe("query clean-up", () => {
  test("hidden joiner removed, digits of every script become 0-9", () => {
    expect(normalise("છોડ્\u200cયાનું ૧૨૫૦ १८ ௧௮ ۱۸ ౧౮ ൧൮")).toBe("છોડ્યાનું 1250 18 18 18 18 18");
  });

  test("search operators typed by a visitor are only words", () => {
    expect(ftsQuery('pension" OR name:* NEAR(')).toBe('"pension" OR "OR" OR "name" OR "NEAR"');
    expect(ftsQuery("?! ...")).toBe("");
  });
});

describe("merge (search experiment)", () => {
  test("a passage high in both lists beats one that tops a single list", () => {
    // b: 1/62 + 1/61   a: 1/61 + 1/63   c: 1/62   d: 1/63
    expect(ids(merge([["a", "b", "d"], ["b", "c", "a"]]))).toEqual(["b", "a", "c", "d"]);
    expect(merge([["a"], ["a"]])[0]!.score).toBeCloseTo(2 / 61);
  });
});

describe("states", () => {
  test.each([
    ["widow pension in Gujarat", ["Gujarat"]],
    ["ગુજરાતમાં વિધવા પેન્શન", ["Gujarat"]],
    ["गुजरात में विधवा पेंशन", ["Gujarat"]],
    ["money to buy a goat", []],
    ["scholarship in goa?", ["Goa"]],
    ["Punjab or Gujarat", ["Gujarat", "Punjab"]],
  ])("%s → %j", (question, expected) => {
    expect(statesNamed(question).sort()).toEqual(expected);
  });

  test("another state's scheme is never offered, and the own state shares the top with all-India schemes", () => {
    const scheme = (id: string, ...states: string[]): Scheme => ({ id, name: id, states });
    const list = [scheme("p", "Punjab"), scheme("i1", "All"), scheme("i2", "All"), scheme("g", "Gujarat", "Goa")];
    expect(ids(preferState(list, ["Gujarat"]))).toEqual(["g", "i1", "i2"]);
    // No state known: all-India schemes take every second place, so a crowd of state schemes cannot hide them.
    const crowd = [scheme("p", "Punjab"), scheme("b", "Bihar"), scheme("g", "Goa"), scheme("i1", "All"), scheme("i2", "All")];
    expect(ids(preferState(crowd, []))).toEqual(["p", "i1", "b", "i2", "g"]);
  });
});

describe("finding schemes", () => {
  test("the state in the question beats the state chosen on the page", async () => {
    nearest = ["ignwpsp", "ignwps", "gspsg"];
    expect(ids(await findSchemes(env(), "widow pension in Gujarat", "Punjab"))).toEqual(["gspsg", "ignwps"]);
    expect(ids(await findSchemes(env(), "widow pension", "Punjab"))).toEqual(["ignwpsp", "ignwps"]);
  });

  test("a scheme whose id is too long for the vector index is still found", async () => {
    nearest = [LONG_ID.slice(0, 64)];
    expect(ids(await findSchemes(env(), "treatment"))).toEqual([LONG_ID]);
  });

  test("word search answers when meaning search is out of quota, also in Gujarati", async () => {
    nearest = new Error("quota used up");
    expect(ids(await findSchemes(env(), "ગંગા પેન્શન"))[0]).toBe("gspsg");
  });

  test("passages come back best first", async () => {
    nearest = ["gspsg", "ignwps", "pm-kisan"];
    scores = [{ id: 0, score: 0.2 }, { id: 3, score: 0.9 }, { id: 1, score: 0.5 }];
    const found = await search(env(), "who can get it", undefined, 2);
    expect(ids(found)).toEqual(["ignwps.en.eligibility", "gspsg.en.eligibility"]);
  });
});
