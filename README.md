# SchemeCite

Ask about Indian government schemes in English, Hindi or Gujarati and see the exact official passage behind the answer.

This is a student project, not an official service. Check the linked scheme page before you apply.

**Live:** <https://schemecite.your-people.workers.dev>

**Status:** Task 1 of 6. The live page is a keyword search over 7 schemes, in English. Three more schemes, and the Hindi
and Gujarati text, are in the repo but stay off the live site until their reuse terms are settled. It finds passages; it
does not answer questions yet.

## Run it

You need [uv](https://docs.astral.sh/uv/) and Node.js 22.19 or newer.

```sh
uv sync
npm install
npm run dev            # loads the data and starts the site on your computer
```

Tests: `uv run pytest` for the data, `npm test` and `npm run typecheck` for the site.

## How the data is made

1. `ingest/snapshot.py` trims a saved page to its scheme text (`data/raw/`).
2. `ingest/ocr.py` reads the Hindi PDFs as images and checks every number (`data/ocr/`). You only need this step,
   with Tesseract and Poppler, to redo the OCR.
3. `ingest/parse.py` splits each source into passages by section (`data/passages.jsonl`).
4. `ingest/load.py` writes the SQL that fills D1.

`ingest/sources.json` lists every source with its link and fetch date.

## What fails

- "who cannot get PM-KISAN" shows who *can* get it first. Keyword search does not understand "cannot".
- "documents required Ujjwala" shows PM-KISAN's documents first, because short passages with common words score high.

Task 2 measures search properly and tries to fix this.

## Limits

20 searches a minute per visitor and 3,000 a day for everyone, set in `wrangler.jsonc` and `worker/src/quota.ts`.
What people type is not saved.

## Credits

Scheme text comes from [myScheme](https://www.myscheme.gov.in/) (Digital India Corporation, MeitY), the
[Women and Child Development Department, Gujarat](https://wcd.gujarat.gov.in/) and
[Jan Suraksha](https://jansuraksha.gov.in/) (Department of Financial Services).
[docs/research.md](docs/research.md) records each site's terms.
