// "Check what I can get": ten schemes whose rules are simple numbers and yes/no facts. Ordinary code, no AI, and
// nothing leaves the visitor's device. Each rule repeats the official page, linked by the scheme's id; the limits are
// tested in worker/test/eligibility.test.ts and against the official text in ingest/tests/test_eligibility.py.

const between = (low, high) => (v) => v.age >= low && v.age <= high;

/** id → what must be true. The key names the reason that is shown when it is not. */
export const RULES = {
  pmsby: { age: between(18, 70) },
  pmjjby: { age: between(18, 50) },
  apy: { age: between(18, 40), tax: (v) => !v.tax },
  "pm-sym": { age: between(18, 40), income: (v) => v.income <= 15000 * 12, tax: (v) => !v.tax },
  "nsap-ignoaps": { age: (v) => v.age >= 60, bpl: (v) => v.bpl },
  ignwps: { age: between(40, 79), widow: (v) => v.widow, bpl: (v) => v.bpl },
  igndps: { age: (v) => v.age >= 18, disability: (v) => v.disability > 80, bpl: (v) => v.bpl },
  // A BPL card is one of several ways to show a poor household, so it is not asked for here.
  pmuy: { age: (v) => v.age >= 18, woman: (v) => v.woman, gas: (v) => !v.gas },
  gspsg: {
    state: (v) => v.state === "gujarat",
    age: (v) => v.age >= 18,
    widow: (v) => v.widow,
    income: (v) => v.income <= (v.city ? 150000 : 120000),
  },
  dpps: { state: (v) => v.state === "punjab", disability: (v) => v.disability > 50, income: (v) => v.income <= 60000 },
};

/** Every scheme with the reasons it does not fit. No reasons means: may be able to apply. */
export const check = (visitor) =>
  Object.entries(RULES).map(([id, rules]) => ({
    id,
    reasons: Object.keys(rules).filter((reason) => !rules[reason](visitor)),
  }));
