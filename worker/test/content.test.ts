import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, test } from "vitest";
// @ts-expect-error plain JavaScript that the browser loads directly
import { LANGS } from "../../public/content.js";
// @ts-expect-error plain JavaScript that the browser loads directly
import { STATES, TOPICS, TOTAL } from "../../public/states.js";
import { LANGUAGES } from "../src/languages";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const paths = (value: unknown, at = ""): string[] =>
  typeof value === "object" && value !== null ? Object.entries(value).flatMap(([key, inner]) => paths(inner, `${at}.${key}`)) : [at];
const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
const english = read("public/text/en.json");

test("the page and the server know the same languages", () => {
  expect(Object.keys(LANGS)).toEqual(Object.keys(LANGUAGES));
});

test("every topic has a name and a picture", () => {
  for (const topic of TOPICS) {
    expect(english.topics[topic], topic).toBeTruthy();
    expect(existsSync(`public/art/${topic}.svg`), topic).toBe(true);
  }
});

describe.each(Object.keys(LANGS))("%s", (lang) => {
  const text = read(`public/text/${lang}.json`);

  test("has every piece of page text, with the same blanks to fill", () => {
    expect(paths(text).sort()).toEqual(paths(english).sort());
    const flat = (value: unknown): string[] => (typeof value === "string" ? [value] : Object.values(value as object).flatMap(flat));
    expect(flat(text).every((words) => words.trim())).toBe(true);
    expect(holes(JSON.stringify(text))).toEqual(holes(JSON.stringify(english)));
  });

  test("has the full scheme list of every state, and every state's name", () => {
    expect(readdirSync(`public/list/${lang}`).length).toBe(STATES.length + 1);
    const ids = new Set(["india", ...STATES.map((s: any) => s.key)].flatMap((key) => read(`public/list/${lang}/${key}.json`).map(([id]: string[]) => id)));
    expect(ids.size).toBe(TOTAL);
    for (const { key, count, name } of STATES) {
      expect(read(`public/list/${lang}/${key}.json`).length, key).toBe(count);
      expect(name[lang], key).toBeTruthy();
    }
  });
});
