import { expect, test } from "vitest";
// @ts-expect-error plain JavaScript that the browser loads directly
import { check } from "../../public/eligibility.js";

const person = { age: 45, income: 50000, state: "gujarat", city: false, woman: true, widow: true, bpl: true, tax: false, gas: false, disability: 90 };
const reasons = (id: string, change: object) => check({ ...person, ...change }).find((r: any) => r.id === id).reasons;

test.each([
  // At each limit, and one step past it.
  ["pmsby", { age: 18 }, []], ["pmsby", { age: 17 }, ["age"]], ["pmsby", { age: 70 }, []], ["pmsby", { age: 71 }, ["age"]],
  ["pmjjby", { age: 50 }, []], ["pmjjby", { age: 51 }, ["age"]],
  ["apy", { age: 40 }, []], ["apy", { age: 41 }, ["age"]], ["apy", { age: 30, tax: true }, ["tax"]],
  ["pm-sym", { age: 40, income: 180000 }, []], ["pm-sym", { age: 40, income: 180001 }, ["income"]],
  ["nsap-ignoaps", { age: 60 }, []], ["nsap-ignoaps", { age: 59 }, ["age"]], ["nsap-ignoaps", { age: 60, bpl: false }, ["bpl"]],
  ["ignwps", { age: 40 }, []], ["ignwps", { age: 39 }, ["age"]], ["ignwps", { age: 79 }, []], ["ignwps", { age: 80 }, ["age"]],
  ["igndps", { disability: 81 }, []], ["igndps", { disability: 80 }, ["disability"]],
  ["pmuy", {}, []], ["pmuy", { gas: true }, ["gas"]], ["pmuy", { woman: false }, ["woman"]],
  ["gspsg", { income: 120000 }, []], ["gspsg", { income: 120001 }, ["income"]],
  ["gspsg", { income: 150000, city: true }, []], ["gspsg", { income: 150001, city: true }, ["income"]],
  ["gspsg", { state: "punjab" }, ["state"]],
  ["dpps", { state: "punjab", income: 60000, disability: 51 }, []], ["dpps", { state: "punjab", income: 60001, disability: 50 }, ["disability", "income"]],
])("%s %j → %j", (id, change, expected) => {
  expect(reasons(id, change)).toEqual(expected);
});
