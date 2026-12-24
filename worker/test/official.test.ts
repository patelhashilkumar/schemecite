import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { type Reply, checkTranslation, linesOf, numbersAgree, toPassages } from "../src/official";

const english = JSON.parse(readFileSync("worker/test/fixtures/pmjjby.en.json", "utf8")) as Record<string, any>;
const en: Reply = { scheme: english.scheme.en, documents: english.documents.en, faqs: english.faqs.en };
const passages = toPassages("pmjjby", "en", en);
const part = (name: string) => passages.find((p) => p.id === `pmjjby.en.${name}`)!;

describe("linesOf", () => {
  test("lists, bold words and links become plain lines", () => {
    const tree = [
      { type: "paragraph", children: [{ text: "Visit the" }, { type: "link", link: "https://a.gov.in/", children: [{ text: "official site" }] }, { text: "." }] },
      { type: "ol_list", children: [{ type: "list_item", children: [{ text: "Pay" }, { bold: true, text: "₹20" }, { text: " a year" }] }] },
      { type: "paragraph", children: [{ text: "" }] },
    ];
    expect(linesOf(tree)).toEqual(["Visit the official site https://a.gov.in/.", "- Pay ₹20 a year"]);
  });

  test("a table row is one line with bars", () => {
    const cell = (text: string) => ({ type: "table_cell", children: [{ type: "paragraph", children: [{ text }] }] });
    expect(linesOf([{ type: "table", children: [{ type: "table_row", children: [cell("Class 9"), cell("₹500")] }] }])).toEqual([
      "Class 9 | ₹500",
    ]);
  });

  test("anything that is not a tree is empty, not a crash", () => {
    expect([linesOf(undefined), linesOf(null), linesOf("x"), linesOf([null, 5])]).toEqual([[], [], [], []]);
  });
});

describe("toPassages", () => {
  test("a real scheme has every part, and both ways to apply", () => {
    expect(passages.map((p) => p.id.split(".")[2])).toEqual(
      expect.arrayContaining(["details", "benefits", "eligibility", "apply-offline", "apply-online", "faq-1"]),
    );
    expect(part("benefits").text).toContain("life cover of ₹ 2.00 Lakh");
    expect(part("apply-online").section).toBe("apply");
    expect(passages.every((p) => p.text.length <= 1600 && p.schemeId === "pmjjby")).toBe(true);
  });

  test("empty parts are left out", () => {
    expect(part("exclusions")).toBeUndefined();
    expect(toPassages("x", "en", {})).toEqual([]);
  });
});

describe("numbersAgree", () => {
  test.each([
    ["Premium payable is ₹ 436/- per annum", "देय प्रीमियम ₹4336/- प्रति वर्ष है", false], // a real mistake on the Hindi page
    ["life cover of ₹ 2.00 Lakh", "₹2 लाख का जीवन बीमा", true],
    ["Step 01: pay", "चरण 1: भुगतान", true],
    ["for one year", "1 વર્ષ માટે", true],
    ["age 18 to 50", "18 முதல் வயது", false],
    ["see https://a.in/2026/x", "https://a.in/2026/x देखें", true],
    ["no numbers", "कोई संख्या नहीं", true],
  ])("%s / %s → %s", (source, translation, expected) => {
    expect(numbersAgree(source, translation)).toBe(expected);
  });
});

describe("checkTranslation", () => {
  const hindi = structuredClone(en) as any;
  const [cover, death, premium] = hindi.scheme.schemeContent.benefits[0].children;
  cover.children = [{ text: "पीएमजेजेबीवाई एक साल का कार्यकाल प्रदान करता है" }, { text: "₹2 लाख का जीवन बीमा" }, { text: "18-50 वर्ष के लिए।" }];
  death.children = [{ text: "इसमें किसी भी कारण से होने वाली मृत्यु शामिल है।" }];
  premium.children = [{ text: "देय प्रीमियम ₹4336/- प्रति वर्ष है" }];
  const checked = checkTranslation(passages, toPassages("pmjjby", "hi", hindi));
  const benefits = checked.find((p) => p.id === "pmjjby.hi.benefits")!;

  test("a line whose amount is wrong is replaced by the official English line", () => {
    expect(benefits.text).toContain("₹2 लाख का जीवन बीमा");
    expect(benefits.text).toContain("₹ 436/- per annum");
    expect(benefits.text).not.toContain("4336");
    expect(benefits.partEnglish).toBe(true);
  });

  test("a part that was never translated is shown in English and says so", () => {
    const without = checkTranslation(passages, toPassages("pmjjby", "hi", { ...hindi, faqs: undefined }));
    const faq = without.find((p) => p.id.endsWith("faq-1"))!;
    expect(faq).toMatchObject({ lang: "en", partEnglish: true });
    expect(without.length).toBe(passages.length);
  });
});
