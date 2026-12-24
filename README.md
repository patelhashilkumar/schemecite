# SchemeCite

Ask about Indian government schemes in English, Hindi or Gujarati and see the exact official passage behind the answer.

This is a student project, not an official service. Check the linked scheme page before you apply.

**Live:** <https://schemecite.your-people.workers.dev>

**Status:** Task 1 of 6. You choose a language, what you need, a scheme and a question, and get the official passage.
The steps work in English, Hindi and Gujarati, but the official text is English only for now: the Hindi and Gujarati
sources, and three more schemes, are in the repo but stay off the live site until their reuse terms are settled.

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

## The website

Plain HTML, CSS and JavaScript in `public/`, with no build step. `content.js` holds every label in three languages and the
amount shown for each scheme; a test checks that each amount is in the official text. `data/schemes.json` is written by
`uv run python -m ingest.load --public`. The steps read only that file, so they keep working when the search limit is used up.

## What fails

These are about the search box, not the steps:

- "who cannot get PM-KISAN" shows who *can* get it first. Keyword search does not understand "cannot".
- "documents required Ujjwala" shows PM-KISAN's documents first, because short passages with common words score high.

Task 2 measures search properly and tries to fix this.

## Limits

20 searches a minute per visitor and 3,000 a day for everyone, set in `wrangler.jsonc` and `worker/src/quota.ts`.
What people type is not saved.

## Credits

Pictures were drawn for this project. Fonts: Baloo 2 and Baloo Bhai 2 by Ek Type, under the Open Font License.

Scheme text comes from [myScheme](https://www.myscheme.gov.in/) (Digital India Corporation, MeitY), the
[Women and Child Development Department, Gujarat](https://wcd.gujarat.gov.in/) and
[Jan Suraksha](https://jansuraksha.gov.in/) (Department of Financial Services).
[docs/research.md](docs/research.md) records each site's terms.
