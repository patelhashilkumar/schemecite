-- Live database. Only ever run this on the schemecite database. Rebuilds the scheme list, keeps everything else.
DROP TABLE IF EXISTS passages_fts;
DROP TABLE IF EXISTS passages;
DROP TABLE IF EXISTS usage;
DROP TABLE IF EXISTS schemes_fts;
DROP TABLE IF EXISTS schemes;

-- states: names joined with "|", or "All" for the whole country.
-- vector_id: the id in Vectorize, which stops at 64 bytes.
CREATE TABLE schemes (id TEXT PRIMARY KEY, vector_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, states TEXT NOT NULL);

-- For word search, the backup when meaning search is down. The default tokenizer cuts Indian words at vowel signs
-- (Unicode marks, Mn and Mc). name and body went through normalise(); queries need the same step.
CREATE VIRTUAL TABLE schemes_fts USING fts5(
  id UNINDEXED,
  name,
  body,
  tokenize = "unicode61 categories 'L* N* Co Mn Mc'"
);

-- Our copy of each official page that somebody opened, so it still opens when myscheme.gov.in is down.
CREATE TABLE IF NOT EXISTS official (
  id TEXT NOT NULL, lang TEXT NOT NULL, day TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (id, lang)
);

-- Daily totals for all visitors together: searches, and pages read from myscheme.gov.in.
CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, kind));

-- Neurons (Workers AI's unit) spent each day. salt makes the visitor codes below useless after the day ends.
CREATE TABLE IF NOT EXISTS spend (day TEXT PRIMARY KEY, neurons REAL NOT NULL, salt TEXT NOT NULL);

-- Questions asked per visitor per day. visitor is a salted hash, never an address. Old days are deleted.
CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, visitor TEXT NOT NULL, asked INTEGER NOT NULL, PRIMARY KEY (day, visitor));

-- Answers already paid for. key is a hash of the question, so the question itself is never stored.
CREATE TABLE IF NOT EXISTS answers (key TEXT PRIMARY KEY, day TEXT NOT NULL, body TEXT NOT NULL);
