/** A small database of its own for tests: five schemes with made-up short texts. */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { type Reply, toPassages } from "../src/official";
import { normalise, vectorId } from "../src/search";

const paragraph = (text: string) => [{ type: "paragraph", children: [{ text }] }];
const reply = (name: string, benefits: string, eligibility: string): Reply => ({
  scheme: {
    basicDetails: { schemeName: name },
    schemeContent: { benefits: paragraph(benefits) },
    eligibilityCriteria: { eligibilityDescription: paragraph(eligibility) },
  },
});
/** A real one. Vectorize ids stop at 64 bytes. */
export const LONG_ID = "amakcbkassistance-for-major-ailments-karmika-chikitsa-bhagya-kbocwwb";
const SCHEMES: [string, string, string[], Reply][] = [
  ["gspsg", "Ganga Swarupa Pension ગંગા સ્વરૂપા", ["Gujarat"], reply("Ganga Swarupa Pension", "₹1,250 a month.", "Widows of Gujarat.")],
  ["ignwps", "National Widow Pension", ["All"], reply("National Widow Pension", "₹300 a month.", "Widows aged 40 to 79.")],
  ["ignwpsp", "Widow Pension Punjab", ["Punjab"], reply("Widow Pension Punjab", "₹300 a month.", "Widows of Punjab.")],
  ["pm-kisan", "PM-KISAN farmers", ["All"], reply("PM-KISAN", "₹6000 a year.", "Farmers with land.")],
  [LONG_ID, "Karmika Chikitsa Bhagya", ["Karnataka"], reply("Karmika Chikitsa Bhagya", "Help with treatment.", "Workers.")],
  ["pmjjby", "Jeevan Jyoti Bima insurance", ["All"], {}], // not saved yet, so it is read live
];
const TABLES = ["counts", "spend", "visits", "answers", "official", "schemes", "schemes_fts"];

/** Each test file gets its own folder, because test files run at the same time. */
export async function openDatabase() {
  const proxy = await getPlatformProxy<Env>({ remoteBindings: false, persist: { path: join(mkdtempSync(join(tmpdir(), "schemecite-")), "v3") } });
  const db = proxy.env.DB;
  const statements = readFileSync("worker/schema.sql", "utf8").replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
  await db.batch(statements.map((sql) => db.prepare(sql)));

  const reset = async () => {
    const today = new Date().toISOString().slice(0, 10);
    await db.batch([
      ...TABLES.map((table) => db.prepare(`DELETE FROM ${table}`)),
      ...SCHEMES.flatMap(([id, name, states, page]) => [
        db.prepare("INSERT INTO schemes VALUES (?, ?, ?, ?)").bind(id, vectorId(id), name, states.join("|")),
        db.prepare("INSERT INTO schemes_fts VALUES (?, ?, '')").bind(id, normalise(name)),
        ...(page.scheme
          ? (["en", "gu", "hi"] as const).map((lang) =>
              db.prepare("INSERT INTO official VALUES (?, ?, ?, ?)").bind(
                id, lang, today,
                JSON.stringify({ id, name, states, url: "u", fetchedAt: today, passages: toPassages(id, lang, page, today, states.join()) }),
              ),
            )
          : []),
      ]),
    ]);
  };
  await reset();
  return { proxy, db, reset };
}
