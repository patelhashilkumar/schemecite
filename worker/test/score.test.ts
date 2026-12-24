import { expect, test } from "vitest";
import { type SavedAnswer, isRight } from "../../eval/shared";

const row = (output: string, cited: string, trick = false) =>
  ({ id: "house-village.en", lang: "en", question: "?", trick, schemeId: trick ? null : "pmay-g",
     answer: { output, refused: !output, claims: [], passages: [{ schemeId: cited }] } }) as unknown as SavedAnswer;

test("the right amount from another scheme is not a right answer", () => {
  expect(isRight(row("₹1,20,000 is given.", "pmay-g"))).toBe(true);
  expect(isRight(row("₹1,20,000 is given.", "aayu"))).toBe(false);
  expect(isRight(row("₹1,30,000 is given.", "pmay-g"))).toBe(false);
  expect(isRight(row("", "pmay-g", true))).toBe(true);
});
