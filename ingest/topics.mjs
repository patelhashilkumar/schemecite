/** The picture cards of the "need" step. A scheme can be under several. Order is the order on the page. */
const category = (name) => (scheme) => scheme.schemeCategory?.includes(name);
/** Looks at the name and the official tags, not at the summary, where these words are often only mentioned. */
const words = (pattern) => (scheme) => pattern.test([scheme.schemeName, ...(scheme.tags ?? [])].join(" | "));

const RULES = {
  farming: category("Agriculture,Rural & Environment"),
  study: category("Education & Learning"),
  pension: words(/pension/i),
  widow: words(/widow/i),
  health: category("Health & Wellness"),
  mother: words(/matern|pregnan|new ?born|child ?birth|\bjanani\b|\bmatru|\bmatri|infant/i),
  girl: words(/\bgirl|daughter|\bbeti\b|kanya|marriage|wedding|vivah|shagun/i),
  home: category("Housing & Shelter"),
  energy: words(/\blpg\b|solar|biogas|electricity|\bgas\b|ujjwala/i),
  food: words(/ration\b|\bfood|nutrition|\bmeal|annapurna|\banna\b/i),
  insurance: words(/insurance|\bbima\b|accident(al)? (death|claim)/i),
  business: category("Business & Entrepreneurship"),
  worker: words(/worker|labou?r|\bshramik|artisan|weaver|\bbocw|majdoor|mazdoor/i),
  internship: words(/\bintern(s|ship)?\b|apprentic|skill|training/i),
  disability: words(/disab|divyang|specially.abled|blind|\bdeaf|handicap/i),
};
export const TOPICS = [...Object.keys(RULES), "other"];

export function topicsOf(scheme) {
  const found = Object.keys(RULES).filter((topic) => RULES[topic](scheme));
  return found.length ? found : ["other"];
}
