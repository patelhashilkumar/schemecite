import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// @ts-expect-error plain JavaScript that the browser loads directly
import { LANGS, QUESTIONS, SCHEMES, TEXT, TOPICS } from "../../public/content.js";

type Passage = { id: string; section: string; text: string };
const data = JSON.parse(readFileSync("public/data/schemes.json", "utf8")) as Record<
  string,
  { url: string; fetchedAt: string; passages: Passage[] }
>;

const paths = (value: unknown, at = ""): string[] =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, inner]) => paths(inner, `${at}.${key}`))
    : [at];

test.each(["hi", "gu"])("%s has every piece of text that English has", (lang) => {
  expect(paths(TEXT[lang])).toEqual(paths(TEXT.en));
});

test("every language, topic and question is covered", () => {
  expect(Object.keys(TEXT)).toEqual(Object.keys(LANGS));
  for (const lang of Object.keys(LANGS)) {
    expect(Object.keys(TEXT[lang].topics)).toEqual(Object.keys(TOPICS));
    expect(Object.keys(TEXT[lang].questions)).toEqual(QUESTIONS);
  }
});

describe.each(Object.keys(data))("%s", (id) => {
  const passages = data[id]!.passages;

  test("can be reached from a topic and has names, a picture and the public source", () => {
    expect(Object.values(TOPICS).flat()).toContain(id);
    for (const lang of Object.keys(LANGS)) {
      expect(SCHEMES[id].name[lang]).toBeTruthy();
      expect(SCHEMES[id].about[lang]).toBeTruthy();
    }
    expect(existsSync(`public/art/${id}.svg`)).toBe(true);
    expect(data[id]!.url).toMatch(/^https:\/\/www\.myscheme\.gov\.in\/schemes\//);
  });

  test("the big amount is in the official benefits text", () => {
    const benefits = passages.filter((p) => p.section === "benefits").map((p) => p.text).join("\n");
    expect(benefits).toContain(SCHEMES[id].fact.quote);
    const digits = (text: string) => text.replace(/[^0-9]/g, "");
    const shown = SCHEMES[id].fact.amount.includes("lakh") ? "2" : digits(SCHEMES[id].fact.amount.split("–").pop());
    expect(digits(SCHEMES[id].fact.quote).startsWith(shown) || digits(SCHEMES[id].fact.quote).endsWith(shown)).toBe(true);
  });
});
