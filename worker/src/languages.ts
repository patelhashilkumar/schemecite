/** Every language of the page. bge-m3 (search) and Gemma (answers) read all of them. public/content.js has the same list. */
export const LANGUAGES = {
  en: "English",
  hi: "Hindi",
  gu: "Gujarati",
  mr: "Marathi",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
  or: "Odia",
  as: "Assamese",
  ur: "Urdu",
} as const;
export type PageLanguage = keyof typeof LANGUAGES;
export type Language = (typeof LANGUAGES)[PageLanguage];

/** Letters, and the languages written with them. The first is used unless the page is in another one of them. */
export const SCRIPTS: [RegExp, PageLanguage[]][] = [
  [/\p{Script=Gujarati}/u, ["gu"]],
  [/\p{Script=Devanagari}/u, ["hi", "mr"]],
  [/\p{Script=Bengali}/u, ["bn", "as"]],
  [/\p{Script=Tamil}/u, ["ta"]],
  [/\p{Script=Telugu}/u, ["te"]],
  [/\p{Script=Kannada}/u, ["kn"]],
  [/\p{Script=Malayalam}/u, ["ml"]],
  [/\p{Script=Gurmukhi}/u, ["pa"]],
  [/\p{Script=Oriya}/u, ["or"]],
  [/\p{Script=Arabic}/u, ["ur"]],
];
