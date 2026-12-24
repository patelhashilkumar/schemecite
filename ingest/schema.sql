-- Tables of the search experiment (eval/retrieval.ts), in a local database only. The live tables are in worker/schema.sql.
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
