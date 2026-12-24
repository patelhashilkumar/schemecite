# Research notes, 24 December 2026

What was checked, and where the project moved away from the first plan.

## Changes to the plan

| First plan | What I found | What we do |
| --- | --- | --- |
| About 100 schemes, chosen by hand | The search page of myScheme loads its whole list, 5,268 schemes with states and tags, in 53 requests per language | All of them, by state. `npm run lists` |
| Sources give English, Hindi and Gujarati | **My first finding was wrong.** Opening `/hi/schemes/…` directly shows English paragraphs, so I reported that no Hindi exists. Changing the language on the page loads a full translation, in 14 languages besides English | Official text in 13 languages, read live |
| (not in the plan) | The translations are made by a machine and some amounts are wrong. Hindi PMJJBY gives the premium as ₹4336, not ₹436 | Every line's numbers are compared with the English page |
| (not in the plan) | myscheme.gov.in answers 403 to a request without a User-Agent, and 200 to one that says who it is | We send "SchemeCite student project", keep each page for a week and read at most 3,000 a day |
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
  Each vector is filed under one state, so schemes of several states have copies: 5,342 vectors. The site keeps the
  first 900 numbers of each. See results/schemes.json.
- Thinking can be switched off with `chat_template_kwargs: { enable_thinking: false }`. Test this on Gemma in Task 3.
- Cloudflare now recommends its new `cf` tool for new projects. We use Wrangler because loading a large SQL file
  into D1 still needs it.

## Source terms

| Site | What it allows | Status |
| --- | --- | --- |
| myscheme.gov.in | [Copyright policy](https://www.myscheme.gov.in/copyright-policy): free to reproduce if accurate, not misleading, and the source is shown prominently. `robots.txt` allows scheme pages. The [terms of use](https://www.myscheme.gov.in/terms-of-use) say nothing about automated download | OK with credit |
| wcd.gujarat.gov.in, jansuraksha.gov.in | No reuse policy found | Not used, and not in this repo |
| cmhelpline.cg.gov.in, yuvasathi.in | "All rights reserved" (Hindi text, looked at only) | Not used |

myScheme's Kashmiri and Maithili versions are not on the site yet: nobody has written the page's own text in them.

## Problems in the sources

- **Hidden tabs.** myScheme loads only the open "how to apply" tab. The saved pages of the search
  experiment (`data/raw/`) mark this with `missing-tab`. The live site reads all tabs.
- **Blank section.** "Documents Required" is empty on myScheme for PMSBY and PMJJBY.
- **Likely mistakes on official pages** are kept as they are: the PMSBY page says "Coverage under PMJJBY".

## Not checked yet

Groq as the backup model: the code has a switch for it, but it was never run, because it needs an account key.
