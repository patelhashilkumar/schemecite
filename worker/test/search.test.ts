import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { loadOfficial } from "../src/official";
import { merge } from "../../eval/passages";
import { alternate, atMostEach, embeddingNeurons, findSchemes, ftsQuery, mergeRanks, normalise, search, statesNamed, vectorId } from "../src/search";
import { LONG_ID, openDatabase } from "./database";

let database: Awaited<ReturnType<typeof openDatabase>>;
let nearest: string[] | Error = [];
let spaces: (string | undefined)[] = [];
let scores: { id: number; score: number }[] = [];
const env = () =>
  ({
    ...database.proxy.env,
    AI: { run: async (_: string, input: { text?: unknown }) => (input.text ? { data: [new Array(1024).fill(0.1)] } : { response: scores }) },
    VECTORS: {
      query: async (vector: number[], options: { namespace?: string }) => {
        spaces.push(options.namespace);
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
  spaces = [];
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

  test("all-India and state schemes take turns, so neither can crowd out the other", () => {
    expect(alternate(["i1", "i2", "i3"], ["s1"])).toEqual(["i1", "s1", "i2", "i3"]);
    expect(alternate([], ["s1", "s2"])).toEqual(["s1", "s2"]);
  });

  test("meaning counts twice as much as shared words, and a scheme in both lists wins", () => {
    // a: 1/11   b: 1/12 + 0.5/11   c: 0.5/12
    expect(mergeRanks(["a", "b"], ["b", "c"])).toEqual(["b", "a", "c"]);
  });
});

describe("finding schemes", () => {
  test("the state comes from the official list, because pages often leave it empty", async () => {
    const page = { basicDetails: { schemeName: "Karmika" }, schemeContent: { benefits: [{ type: "paragraph", children: [{ text: "Help." }] }] } };
    vi.stubGlobal("fetch", async () => Response.json({ data: { en: page, _id: "1" } }));
    await database.db.prepare("DELETE FROM official WHERE id = ?").bind(LONG_ID).run();
    const official = await loadOfficial(database.db, LONG_ID, "en");
    vi.unstubAllGlobals();
    expect(official?.states).toEqual(["Karnataka"]);
    expect(official?.passages[0]?.state).toBe("Karnataka");
    await database.reset();
  });

  test("the state in the question beats the state chosen on the page", async () => {
    nearest = ["ignwpsp", "ignwps", "gspsg"];
    expect(ids(await findSchemes(env(), "widow pension in Gujarat", "Punjab"))).toEqual(["gspsg", "ignwps"]);
    expect(ids(await findSchemes(env(), "widow pension", "Punjab"))).toEqual(["ignwpsp", "ignwps"]);
  });

  test("asks the index for all-India schemes and for the wanted state separately", async () => {
    await findSchemes(env(), "widow pension in Gujarat");
    expect(spaces.toSorted()).toEqual(["All", "Gujarat"]);
    spaces = [];
    nearest = ["ignwpsp", "gspsg", "ignwps"];
    // No state known: a crowd of state schemes cannot hide the all-India one.
    expect(ids(await findSchemes(env(), "?")).slice(0, 2)).toEqual(["ignwps", "ignwpsp"]);
    expect(spaces).toEqual(["All", undefined]);
  });

  test("a scheme of several states has one vector for each, and is found once", async () => {
    nearest = ["gspsg", "gspsg~2"];
    expect(ids(await findSchemes(env(), "?"))).toEqual(["gspsg"]);
    expect(vectorId("gspsg", 1)).toBe("gspsg~2");
  });

  test("a scheme whose id is too long for the vector index is still found", async () => {
    nearest = [LONG_ID.slice(0, 64)];
    expect(ids(await findSchemes(env(), "treatment"))).toEqual([LONG_ID]);
  });

  test("word search answers when meaning search is out of quota, also in Gujarati", async () => {
    nearest = new Error("quota used up");
    expect(ids(await findSchemes(env(), "ગંગા પેન્શન"))[0]).toBe("gspsg");
  });

  test("no state known: all-India passages come first, and state schemes get at most three", async () => {
    nearest = ["gspsg", "ignwpsp", "ignwps"];
    scores = [{ id: 2, score: 0.9 }, { id: 3, score: 0.8 }, { id: 4, score: 0.7 }, { id: 5, score: 0.6 }, { id: 0, score: 0.2 }, { id: 1, score: 0.1 }];
    // Order of the six passages: ignwps, gspsg, ignwpsp, two each.
    expect((await search(env(), "?", undefined, 5)).map(({ schemeId }) => schemeId)).toEqual(["ignwps", "ignwps", "gspsg", "gspsg", "ignwpsp"]);
    // With a state, the best passage simply comes first.
    expect((await search(env(), "?", "Gujarat", 3)).length).toBe(3);
  });

  test("scoring passages is counted, because it costs more than the answer", async () => {
    nearest = ["gspsg", "ignwps", "ignwpsp"];
    scores = [{ id: 0, score: 1 }];
    let neurons = 0;
    await search(env(), "?", undefined, 5, (n) => (neurons += n));
    expect(neurons).toBeGreaterThan(0);
    // 32,000 tokens of about 3.5 letters cost 34 Neurons.
    expect(embeddingNeurons(112_000)).toBeCloseTo(34.4, 1);
  });

  test("one scheme cannot fill the answer: at most three passages each", () => {
    const list = ["a", "a", "a", "a", "b", "a", "c"].map((schemeId, i) => ({ schemeId, i }));
    expect(atMostEach(list, 3).map(({ i }) => i)).toEqual([0, 1, 2, 4, 6]);
  });

  test("passages come back best first", async () => {
    nearest = ["gspsg", "ignwps", "pm-kisan"];
    scores = [{ id: 0, score: 0.2 }, { id: 3, score: 0.9 }, { id: 1, score: 0.5 }];
    const found = await search(env(), "who can get it", "Gujarat", 2);
    expect(ids(found)).toEqual(["ignwps.en.eligibility", "gspsg.en.eligibility"]);
  });
});
