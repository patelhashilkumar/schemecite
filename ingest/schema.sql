-- Rebuilds the search tables from scratch. Only ever run this on the schemecite database.
DROP TABLE IF EXISTS passages_fts;
DROP TABLE IF EXISTS passages;

CREATE TABLE passages (
  id TEXT PRIMARY KEY,
  scheme_id TEXT NOT NULL,
  scheme_name TEXT NOT NULL,
  names TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('Central', 'Gujarat', 'Punjab')),
  section TEXT NOT NULL CHECK (section IN ('benefits', 'eligibility', 'documents', 'apply', 'other')),
  lang TEXT NOT NULL CHECK (lang IN ('en', 'hi', 'gu')),
  text TEXT NOT NULL,
  url TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);

-- The default tokenizer cuts Hindi and Gujarati words at vowel signs (Unicode marks, Mn and Mc).
-- name and body hold text passed through ingest/text.py normalise(); queries need the same step.
CREATE VIRTUAL TABLE passages_fts USING fts5(
  id UNINDEXED,
  name,
  body,
  tokenize = "unicode61 categories 'L* N* Co Mn Mc'"
);

-- One row per day, for the daily search cap. Kept when passages are reloaded.
CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, searches INTEGER NOT NULL);

-- Neurons (Workers AI's unit) spent each day. salt makes the visitor codes below useless after the day ends.
CREATE TABLE IF NOT EXISTS spend (day TEXT PRIMARY KEY, neurons REAL NOT NULL, salt TEXT NOT NULL);

-- Questions asked per visitor per day. visitor is a salted hash, never an address. Old days are deleted.
CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, visitor TEXT NOT NULL, asked INTEGER NOT NULL, PRIMARY KEY (day, visitor));

-- Answers already paid for. key is a hash of the question, so the question itself is never stored.
-- Emptied when passages are reloaded, because the answers quote them.
DROP TABLE IF EXISTS answers;
CREATE TABLE answers (key TEXT PRIMARY KEY, body TEXT NOT NULL);
