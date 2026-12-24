# Research notes, 24 December 2026

What was checked before Task 1, and where PLAN.md needs to change.

## Changes to the plan

| PLAN.md says | What I found | What we do |
| --- | --- | --- |
| Sources give English, Hindi and Gujarati | myScheme's `/hi/` and `/gu/` pages translate only the headings. The scheme text stays in English (checked on PM-KISAN, PMSBY and Ganga Swarupa Pension) | English from myScheme, Gujarati from wcd.gujarat.gov.in, Hindi from the Jan Suraksha rules |
| Docling or PaddleOCR-VL-1.8 for scanned pages | PaddleOCR-VL's published language list has Hindi but not Gujarati. The 1.8 notes add other scripts and do not mention Gujarati | Tesseract 5 for Hindi, which is small and needs no GPU |
| The tokenizer setting keeps whole words | True, but a hidden character (U+200C) inside some words still splits them, and "૧૨૫૦" does not match "1250" | `normalise()` in `ingest/text.py`. The Worker must do the same to every query in Task 2 |
| `Passage` has no scheme name | The Data section says to keep the name with each passage | Added `schemeName` |
| Workers: "50 outside calls per request" | Still true for outside calls. Calls to Cloudflare's own services have a separate limit of 1,000 | Nothing to change |

## Confirmed

- D1 includes FTS5 and `fts5vocab`. A database with FTS5 tables can be exported only in a form that cannot be
  loaded back into D1, so `data/passages.jsonl` is the real copy and D1 is rebuilt from it.
- D1 free plan: 10 databases, 500 MB each, 5 million rows read and 100,000 rows written a day.
  Since 1 September 2026 queries fail once a daily limit is reached, for every database on the account.
- Workers AI: 10,000 free Neurons a day. Gemma 4 26B is still on the free plan and costs 9,091 Neurons per million
  input tokens and 27,273 per million output tokens. `bge-m3` 1,075, `bge-reranker-base` 283.
- Vectorize free plan: 5 million stored dimensions. `bge-m3` uses 1,024 per passage, so about 4,880 passages fit.
- Thinking can be switched off with `chat_template_kwargs: { enable_thinking: false }`. Test this on Gemma in Task 3.
- Cloudflare now recommends its new `cf` tool for new projects. We use Wrangler because loading a large SQL file
  into D1 still needs it.

## Source terms

| Site | What it allows | Status |
| --- | --- | --- |
| myscheme.gov.in | [Copyright policy](https://www.myscheme.gov.in/copyright-policy): free to reproduce if accurate, not misleading, and the source is shown prominently. `robots.txt` allows scheme pages. The [terms of use](https://www.myscheme.gov.in/terms-of-use) say nothing about automated download | OK with credit |
| wcd.gujarat.gov.in | No reuse policy found, only a copyright line | **Ask or decide before going public** |
| jansuraksha.gov.in | No reuse policy found | **Ask or decide before going public** |
| cmhelpline.cg.gov.in, yuvasathi.in | "All rights reserved" (Hindi text, looked at only) | Not used |

Each page used was fetched once, on 24 December 2026.

## Problems in the sources

- **Broken text in PDFs.** The Hindi rules PDFs have a garbled text layer, so they are read as images. Hindi-only OCR
  turned "18 to 70 years" into "8 to 70 years". `ingest/ocr.py` now compares every number with the PDF and saves
  nothing if one differs. It cannot catch a misread word, so the Hindi text still needs a check by eye.
- **Gujarati rules PDFs left out.** They use an old non-Unicode font, and OCR of their slanted type was unreadable.
  This means PMSBY and PMJJBY have no Gujarati text yet.
- **Hidden tabs.** myScheme loads only the open "how to apply" tab. Missing: offline steps for APY, online steps for
  PMSBY and PMJJBY. The snapshots mark this with `missing-tab`.
- **Blank section.** "Documents Required" is empty on myScheme for PMSBY and PMJJBY.
- **Likely mistakes on official pages**, kept as they are: the Mahila Swavlamban page gives its income limits as
  "રૂ.૧.૨૦ હજાર" and "રૂ.૧.૫૦ હજાર" (1.20 and 1.50 *thousand*), probably meaning lakh. The PMSBY page says
  "Coverage under PMJJBY".
- **Old PDFs.** The Gujarati Atal Pension FAQ was made in February 2016. Check the date on any PDF before using it.

## Not checked yet

Groq and Gemini limits (they show in your own account), the visual page retriever (Task 5), and whether
`schemecite.your-people.workers.dev` is free. quality gate must be ready before Task 6.
