import { type Claim, answer, isRomanHindi, replyLanguage, toHindiLetters } from "./answer.ts";
import { completer } from "./complete.ts";
import { LANGUAGES, type PageLanguage } from "./languages.ts";
import { loadOfficial } from "./official.ts";
import { hash } from "./quota.ts";
import { type Passage, preferState, schemesByWords, search, statesNamed } from "./search.ts";
import { verify } from "./verify.ts";

export interface Question {
  /** Already through hidePersonal(). */
  input: string;
  lang: PageLanguage;
  /** From the step pages: answer from this scheme's own section instead of searching. */
  scheme?: string;
  section?: string;
  /** Chosen on the page. A state named in the question comes first. */
  state?: string;
}
export interface Answer {
  output: string;
  claims: Claim[];
  refused: boolean;
  /** The passages the claims cite or, for a refusal, the nearest ones. */
  passages: Passage[];
}

const key = ({ input, lang, scheme, section, state }: Question) =>
  hash(JSON.stringify([input.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu)?.join(" "), lang, scheme, section, state]));

export async function savedAnswer(env: Env, question: Question): Promise<Answer | null> {
  const body = await env.DB.prepare("SELECT body FROM answers WHERE key = ? AND day > date('now', '-7 days')").bind(await key(question)).first<string>("body");
  return body ? JSON.parse(body) : null;
}

async function schemePassages(db: D1Database, scheme: string, section: string): Promise<Passage[]> {
  const page = await loadOfficial(db, scheme, "en");
  return (page?.passages ?? []).filter((p) => p.section === section && !p.id.includes(".faq")).slice(0, 5);
}

/** The same passages in the visitor's language, where the government has them. */
export async function inLanguage(db: D1Database, passages: Passage[], lang: PageLanguage): Promise<Passage[]> {
  if (lang === "en") return passages;
  const ids = [...new Set(passages.map(({ schemeId }) => schemeId))];
  const pages = await Promise.all(ids.map((id) => loadOfficial(db, id, lang).catch(() => null)));
  const translated = new Map(pages.flatMap((page) => page?.passages ?? []).map((p) => [p.id.split(".").toSpliced(1, 1).join("."), p]));
  return passages.map((p) => {
    const other = translated.get(p.id.split(".").toSpliced(1, 1).join("."));
    // Keep the English id: the claims point to it.
    return other ? { ...other, id: p.id } : p;
  });
}

/** Search, answer, check. cost.neurons grows as the model is used, also when a later step fails. */
export async function ask(env: Env, question: Question, cost: { neurons: number }): Promise<Answer> {
  const complete = completer(env, (neurons) => (cost.neurons += neurons));
  const { lang, scheme, section } = question;
  const input = isRomanHindi(question.input) ? await toHindiLetters(question.input, complete) : question.input;
  const near = scheme && section ? await schemePassages(env.DB, scheme, section) : await search(env, input, question.state);
  const language = scheme ? LANGUAGES[lang] : replyLanguage(input, lang);
  const claims = await verify(input, await answer(input, near, language, complete), near, complete);
  const cited = near.filter(({ id }) => claims.some(({ passageIds }) => passageIds.includes(id)));
  const result: Answer = {
    output: claims.map(({ text }) => text).join(" "),
    claims,
    refused: !claims.length,
    passages: await inLanguage(env.DB, claims.length ? cited : near.slice(0, 3), lang),
  };
  await env.DB.prepare("INSERT OR REPLACE INTO answers VALUES (?, date('now'), ?)").bind(await key(question), JSON.stringify(result)).run();
  return result;
}

/** Without any model: the benefits of the schemes whose names and summaries share words with the question. */
export async function nearestByWords(db: D1Database, { input, lang, state }: Question): Promise<Passage[]> {
  const named = statesNamed(input);
  const schemes = preferState(await schemesByWords(db, input), named.length ? named : state ? [state] : []).slice(0, 3);
  const pages = await Promise.all(schemes.map(({ id }) => loadOfficial(db, id, lang).catch(() => null)));
  return pages.flatMap((page) => page?.passages.find((p) => p.section === "benefits") ?? page?.passages[0] ?? []);
}
