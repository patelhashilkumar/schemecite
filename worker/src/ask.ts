import { type Claim, type PageLanguage, answer, isRomanHindi, replyLanguage, toHindiLetters } from "./answer";
import { completer } from "./complete";
import { hash } from "./quota";
import { type Passage, search } from "./search";
import { verify } from "./verify";

export interface Question {
  /** Already through hidePersonal(). */
  input: string;
  lang: PageLanguage;
  /** From the step pages: answer from this scheme's own section instead of searching. */
  scheme?: string;
  section?: string;
}
export interface Answer {
  output: string;
  claims: Claim[];
  refused: boolean;
  /** The passages the claims cite or, for a refusal, the nearest ones. */
  passages: Passage[];
}

const key = ({ input, lang, scheme, section }: Question) =>
  hash(JSON.stringify([input.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu)?.join(" "), lang, scheme, section]));

export async function savedAnswer(env: Env, question: Question): Promise<Answer | null> {
  const body = await env.DB.prepare("SELECT body FROM answers WHERE key = ?").bind(await key(question)).first<string>("body");
  return body ? JSON.parse(body) : null;
}

async function schemePassages(db: D1Database, scheme: string, section: string): Promise<Passage[]> {
  const { results } = await db
    .prepare(
      `SELECT id, scheme_id AS schemeId, scheme_name AS schemeName, state, section, lang, text, url,
              fetched_at AS fetchedAt
       FROM passages WHERE scheme_id = ? AND section = ? ORDER BY rowid LIMIT 5`,
    )
    .bind(scheme, section)
    .all<Passage>();
  return results;
}

/** Search, answer, check. cost.neurons grows as the model is used, also when a later step fails. */
export async function ask(env: Env, question: Question, cost: { neurons: number }): Promise<Answer> {
  const complete = completer(env, (neurons) => (cost.neurons += neurons));
  const { lang, scheme, section } = question;
  const input = isRomanHindi(question.input) ? await toHindiLetters(question.input, complete) : question.input;
  const near = scheme && section ? await schemePassages(env.DB, scheme, section) : await search(env, input);
  const language = scheme ? ({ en: "English", hi: "Hindi", gu: "Gujarati" } as const)[lang] : replyLanguage(input, lang);
  const claims = await verify(input, await answer(input, near, language, complete), near, complete);
  const cited = near.filter(({ id }) => claims.some(({ passageIds }) => passageIds.includes(id)));
  const result: Answer = {
    output: claims.map(({ text }) => text).join(" "),
    claims,
    refused: !claims.length,
    passages: claims.length ? cited : near.slice(0, 3),
  };
  await env.DB.prepare("INSERT OR REPLACE INTO answers VALUES (?, ?)").bind(await key(question), JSON.stringify(result)).run();
  return result;
}
