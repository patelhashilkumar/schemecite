import type { PageLanguage } from "./languages.ts";
import { OFFICIAL_PER_DAY, underCap } from "./quota.ts";
import type { Passage } from "./search.ts";
import { numbers } from "./verify.ts";

/** What the three official replies for one scheme hold in one language. */
export interface Reply {
  scheme?: {
    basicDetails?: { schemeName?: string; schemeCloseDate?: string | null };
    eligibilityCriteria?: { eligibilityDescription?: unknown; beneficiaryState?: { value?: string }[] };
    schemeContent?: { detailedDescription?: unknown; benefits?: unknown; exclusions?: unknown };
    applicationProcess?: { mode?: string; process?: unknown }[];
  };
  documents?: { documents_required?: unknown };
  faqs?: { faqs?: { question?: string; answer?: unknown }[] };
}
/** partEnglish: some or all of it is the English original, because the translation is missing or its numbers differ. */
export type OfficialPassage = Passage & { partEnglish?: boolean };
export interface Official {
  id: string;
  name: string;
  states: string[];
  url: string;
  fetchedAt: string;
  closed?: string;
  passages: OfficialPassage[];
}

// ---------- text ----------

interface Node {
  type?: string;
  text?: string;
  link?: string;
  children?: Node[];
}
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null;
const nodes = (value: unknown): Node[] => (Array.isArray(value) ? value.filter(isNode) : []);
const isInline = (node: Node) => typeof node.text === "string" || node.type === "link";
const tidy = (text: string) => text.replace(/\s+/g, " ").replace(/ ([.,;:)।])/g, "$1").trim();

function inline(node: Node): string {
  if (typeof node.text === "string") return node.text;
  const words = nodes(node.children).map(inline).join(" ").trim();
  // Keep the address of a link such as "official website". Addresses are never translated.
  return node.link && !words.includes("http") ? `${words} ${node.link}` : words;
}

/** The official editor's tree as plain lines. "- " starts a list item and " | " separates table cells. */
export function linesOf(tree: unknown): string[] {
  const lines: string[] = [];
  const add = (text: string, start = "") => {
    const line = tidy(text);
    if (line) lines.push(start + line);
  };
  const walk = (node: Node, start: string) => {
    if (node.type === "table_row") {
      return add(nodes(node.children).map((cell) => linesOf(cell.children).join(" ").replace(/^- /, "")).join(" | "));
    }
    let run = "";
    const item = node.type === "list_item" ? "- " : start;
    for (const child of nodes(node.children)) {
      if (isInline(child)) run += ` ${inline(child)}`;
      else {
        add(run, item);
        run = "";
        walk(child, item);
      }
    }
    add(run, item);
  };
  // Text can also stand at the top, without a paragraph around it.
  if (nodes(tree).some(isInline)) walk({ children: nodes(tree) }, "");
  else for (const node of nodes(tree)) walk(node, "");
  return lines;
}

const LIMIT = 1500;

/** One passage, or several if it is long. Every piece starts with the heading. */
function pieces(heading: string, lines: string[]): string[] {
  const room = LIMIT - heading.length - 1;
  const short = lines.flatMap((line) =>
    line.length <= room ? [line] : (line.match(new RegExp(`.{1,${room - 200}}(?:[.।](?=\\s)|$|.{0,199}(?=\\s|$))`, "gsu")) ?? [line]),
  );
  const result: string[] = [];
  let current = heading;
  for (const line of short) {
    if (current !== heading && current.length + line.length >= LIMIT) {
      result.push(current);
      current = heading;
    }
    current += `\n${line}`;
  }
  return [...result, current];
}

const officialUrl = (id: string, lang: PageLanguage) =>
  `https://www.myscheme.gov.in/${lang === "en" ? "" : `${lang}/`}schemes/${id}`;

export function toPassages(id: string, lang: PageLanguage, reply: Reply, fetchedAt = "", state = ""): OfficialPassage[] {
  const { scheme, documents, faqs } = reply;
  const schemeName = scheme?.basicDetails?.schemeName ?? id;
  const all: OfficialPassage[] = [];
  const add = (part: string, section: Passage["section"], heading: string, lines: string[]) => {
    if (!lines.length) return;
    pieces(heading, lines).forEach((text, i) =>
      all.push({
        id: `${id}.${lang}.${part}${i ? `-${i + 1}` : ""}`,
        schemeId: id,
        schemeName,
        state,
        section,
        lang,
        text,
        url: officialUrl(id, lang),
        fetchedAt,
      }),
    );
  };
  add("details", "other", "Details", linesOf(scheme?.schemeContent?.detailedDescription));
  add("benefits", "benefits", "Benefits", linesOf(scheme?.schemeContent?.benefits));
  add("eligibility", "eligibility", "Eligibility", linesOf(scheme?.eligibilityCriteria?.eligibilityDescription));
  add("exclusions", "eligibility", "Exclusions", linesOf(scheme?.schemeContent?.exclusions));
  for (const [i, { mode = "", process }] of (scheme?.applicationProcess ?? []).entries()) {
    const kind = mode.toLowerCase().match(/[a-z]+/g)?.join("-") || String(i + 1);
    const part = all.some((p) => p.id === `${id}.${lang}.apply-${kind}`) ? `${kind}-${i + 1}` : kind;
    add(`apply-${part}`, "apply", mode || "Application Process", linesOf(process));
  }
  add("documents", "documents", "Documents Required", linesOf(documents?.documents_required));
  for (const [i, { question = "", answer }] of (faqs?.faqs ?? []).entries()) {
    if (question.trim()) add(`faq-${i + 1}`, "other", tidy(question), linesOf(answer));
  }
  return all;
}

// ---------- translations ----------

const WORDS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const plain = (text: string) => text.replace(/https?:\/\/\S+/g, " ");

/** The same numbers on both sides. "one year" may become "1 साल". */
export function numbersAgree(english: string, translation: string): boolean {
  const source = numbers(plain(english));
  const target = numbers(plain(translation));
  const words = WORDS.flatMap((word, n) => (new RegExp(`\\b${word}\\b`, "i").test(english) ? [n] : []));
  const has = (list: number[][], options: number[]) => list.some((other) => other[0] === options[0]);
  return target.every((n) => has(source, n) || words.includes(n[0]!)) && source.every((n) => has(target, n));
}

/**
 * The government's translations come from a machine and some amounts in them are wrong. A line is kept only
 * if its numbers match the English line in the same place; if not, the reader gets the English line.
 */
export function checkTranslation(english: OfficialPassage[], translated: OfficialPassage[]): OfficialPassage[] {
  const byPart = new Map(translated.map((p) => [p.id.split(".")[2], p]));
  return english.map((original) => {
    const other = byPart.get(original.id.split(".")[2]);
    const before = original.text.split("\n");
    const after = other?.text.split("\n") ?? [];
    if (!other || (before.length !== after.length && !numbersAgree(original.text, other.text))) {
      return { ...original, partEnglish: true };
    }
    if (before.length !== after.length) return other;
    const lines = after.map((line, i) => (numbersAgree(before[i]!, line) ? line : before[i]!));
    const partEnglish = lines.some((line, i) => line !== after[i]);
    return partEnglish ? { ...other, text: lines.join("\n"), partEnglish } : other;
  });
}

// ---------- loading ----------

const API = "https://www.myscheme.gov.in/api/apisetu/schemes";
const MAX_AGE_DAYS = 7;

async function get(path: string): Promise<Record<string, unknown> | null> {
  const reply = await fetch(API + path, {
    headers: { "User-Agent": "SchemeCite student project" },
    signal: AbortSignal.timeout(8000),
  });
  if (!reply.ok) throw new Error(`myscheme ${reply.status}`);
  return ((await reply.json()) as { data?: Record<string, unknown> }).data ?? null;
}

async function fetchReply(id: string, lang: PageLanguage): Promise<Reply> {
  const scheme = await get(`?slug=${encodeURIComponent(id)}&lang=${lang}`);
  if (!scheme?._id) return {};
  // These two may be missing for a scheme, which is not a reason to lose the rest.
  const [documents, faqs] = await Promise.all(
    ["documents", "faqs"].map((part) => get(`/${scheme._id}/${part}?lang=${lang}`).catch(() => null)),
  );
  return { scheme: scheme[lang], documents: documents?.[lang], faqs: faqs?.[lang] } as Reply;
}

async function saved(db: D1Database, id: string, lang: PageLanguage) {
  const row = await db
    .prepare("SELECT body, day, day > date('now', ?) AS fresh FROM official WHERE id = ? AND lang = ?")
    .bind(`-${MAX_AGE_DAYS} days`, id, lang)
    .first<{ body: string; day: string; fresh: number }>();
  return row && { official: JSON.parse(row.body) as Official, fresh: row.fresh === 1 };
}

/**
 * A scheme in the visitor's language: our saved copy if it is under a week old, else straight from
 * myscheme.gov.in, else an older copy. Null if there is no such scheme.
 */
export async function loadOfficial(db: D1Database, id: string, lang: PageLanguage): Promise<Official | null> {
  const copy = await saved(db, id, lang);
  if (copy?.fresh) return copy.official;
  try {
    if (!(await underCap(db, "official", OFFICIAL_PER_DAY))) throw new Error("daily cap for official pages reached");
    const [english, reply] = await Promise.all([
      lang === "en" ? null : loadOfficial(db, id, "en"),
      fetchReply(id, lang),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    if (lang !== "en" && !english) return null;
    if (lang === "en" && !reply.scheme) return copy?.official ?? null;
    // From the official list: the page of a scheme often leaves its state empty.
    const listed = await db.prepare("SELECT states FROM schemes WHERE id = ?").bind(id).first<string>("states");
    const states = listed?.split("|") ?? [];
    const fresh = toPassages(id, lang, reply, today, states.join(", ").replace(/^All$/, "All India"));
    const closed = reply.scheme?.basicDetails?.schemeCloseDate?.slice(0, 10) ?? english?.closed;
    const official: Official = {
      id,
      name: reply.scheme?.basicDetails?.schemeName ?? english!.name,
      states,
      url: officialUrl(id, lang),
      fetchedAt: today,
      ...(closed && closed < today ? { closed } : {}),
      passages: english ? checkTranslation(english.passages, fresh) : fresh,
    };
    await db
      .prepare("INSERT OR REPLACE INTO official (id, lang, day, body) VALUES (?, ?, ?, ?)")
      .bind(id, lang, today, JSON.stringify(official))
      .run();
    return official;
  } catch (error) {
    if (copy) return copy.official;
    throw error;
  }
}
