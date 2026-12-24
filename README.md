# SchemeCite

Ask about Indian government schemes in English, Hindi or Gujarati and see the exact official passage behind the answer.

This is a student project, not an official service. Check the linked scheme page before you apply.

**Status:** Task 1 of 6. Ten schemes are parsed and searchable by keyword on your own computer. There is no app yet.

## Run it

You need [uv](https://docs.astral.sh/uv/) and Node.js 22.19 or newer.

```sh
uv sync
npm install
npm run load:local
uv run pytest
```

## How the data is made

1. `ingest/snapshot.py` trims a saved page to its scheme text (`data/raw/`).
2. `ingest/ocr.py` reads the Hindi PDFs as images and checks every number (`data/ocr/`). You only need this step,
   with Tesseract and Poppler, to redo the OCR.
3. `ingest/parse.py` splits each source into passages by section (`data/passages.jsonl`).
4. `ingest/load.py` writes the SQL that fills D1.

`ingest/sources.json` lists every source with its link and fetch date.

## Credits

Scheme text comes from [myScheme](https://www.myscheme.gov.in/) (Digital India Corporation, MeitY), the
[Women and Child Development Department, Gujarat](https://wcd.gujarat.gov.in/) and
[Jan Suraksha](https://jansuraksha.gov.in/) (Department of Financial Services).
[docs/research.md](docs/research.md) records each site's terms.
