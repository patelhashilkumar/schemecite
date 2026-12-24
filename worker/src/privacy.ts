import { normalise } from "./search.ts";

/** Nine or more digits with only spaces or dashes between them: Aadhaar, phone, bank account. Amounts use commas. */
const PERSONAL = /[\w.+-]+@[\w-]+\.[\w.-]+|\b[A-Z]{5}\d{4}[A-Z]\b|(?:\+\s?)?\d(?:[ -]?\d){8,}/gi;

/** Run before a question is stored, logged or sent to a model. */
export const hidePersonal = (text: string): string => normalise(text).replace(PERSONAL, "[hidden]");
