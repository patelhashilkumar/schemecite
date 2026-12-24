// Languages, and the parts of the page that are the same in all of them. Page text is in text/<language>.json.
// dir "rtl" is for scripts written from right to left.
export const LANGS = {
  en: { name: "English", glyph: "A" },
  hi: { name: "हिन्दी", glyph: "अ" },
  gu: { name: "ગુજરાતી", glyph: "ક" },
  mr: { name: "मराठी", glyph: "म" },
  bn: { name: "বাংলা", glyph: "ব" },
  ta: { name: "தமிழ்", glyph: "த" },
  te: { name: "తెలుగు", glyph: "తె" },
  kn: { name: "ಕನ್ನಡ", glyph: "ಕ" },
  ml: { name: "മലയാളം", glyph: "മ" },
  pa: { name: "ਪੰਜਾਬੀ", glyph: "ਪ" },
  or: { name: "ଓଡ଼ିଆ", glyph: "ଓ" },
  as: { name: "অসমীয়া", glyph: "অ" },
  ur: { name: "اردو", glyph: "ا", dir: "rtl" },
};

/** The six questions about a scheme, and the parts of the official page that answer them. */
export const QUESTIONS = {
  benefits: ["benefits"],
  eligibility: ["eligibility", "exclusions"],
  documents: ["documents"],
  apply: ["apply"],
  faq: ["faq"],
  about: ["details"],
};
