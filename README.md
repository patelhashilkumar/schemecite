# SchemeCite

Every Indian central and state government scheme, in 13 languages, with the official words behind each answer.

**Live:** <https://schemecite.your-people.workers.dev>

![SchemeCite: choose a language, a state and a need](docs/screenshot.png)

**Status, 24 December 2026:** the site is live with every scheme on the official site. Answer quality was measured on a small set of questions and nobody has checked the answers by hand yet.

This is a student project, not an official service. Check the linked scheme page before you apply.

## What it does

- **Six steps with pictures:** language, state, need, scheme, question, answer. No typing needed.
- **Ask box:** a short answer in your language. Each line has a number that opens the official passage it came from.
  If the official pages do not hold the answer, it says so and does not guess.
- **Check what I can get:** ten schemes with simple age and income rules. Ordinary code, and nothing leaves your device.

The list and the text come from [myScheme](https://www.myscheme.gov.in/), the government's own directory. The text is
read live and each copy is kept for a week, so a page still opens when the government site is down.

## Results

<!-- results: written by `npm run readme` from results/*.json -->
| Measure | English | Hindi | Gujarati |
| --- | --- | --- | --- |
| Right scheme among the six read, out of all 5,267 schemes (fresh questions) | 17 of 20 | 15 of 20 | 13 of 20 |
| Right passage in the first five, 97 schemes (fresh questions) | 20 of 20 | 20 of 20 | 19 of 20 |
| Answer has the right number | 9 of 10 | 7 of 10 | 5 of 10 |
| Trick questions refused | 5 of 9 | 6 of 9 | 6 of 9 |
| Claims supported, checked by hand | not checked yet | not checked yet | not checked yet |

Middle (median) time for a new answer: **18.8 s**, measured from a laptop. Middle cost of the answer model: **19.5 Neurons**. Scoring the passages costs more than that and was not counted in this run.
One question was also asked in each of the other ten languages: **10 of 10** had the right amount.

"Fresh" questions are about schemes that the search settings were never chosen with. I wrote all the test
questions with an AI assistant, and a person still has to check the Hindi and Gujarati ones.

**Which search won?** Right passage in the first five, 40 questions per language on 97 schemes:

| Method | English | Hindi | Gujarati | Hindi in English letters |
| --- | --- | --- | --- | --- |
| Words only | 23 of 40 | 10 of 40 | 9 of 40 | 5 of 10 |
| **Meaning only (used)** | 40 of 40 | 40 of 40 | 40 of 40 | 5 of 10 |
| Both, merged | 32 of 40 | 34 of 40 | 36 of 40 | 6 of 10 |
| Both, merged, then reranked | 34 of 40 | 36 of 40 | 35 of 40 | 5 of 10 |

These questions were used to improve the search, so this table compares methods; it does not predict accuracy.
The site rewrites Hindi in English letters to Hindi script before searching.
<!-- /results -->

## What fails

- **Hindi typed in English letters** was found only 5 times in 10 by meaning search. The site now rewrites it to Hindi
  script first, but that step is not measured yet.
- **The national scheme is sometimes missed.** "How much help to build a house in a village?" gets Himachal's or
  Uttarakhand's scheme in all three languages, not PM Awas. Choosing a state helps. Gujarati does worst.
- **Questions with no answer are often answered anyway.** "How do I renew my passport?" gets Haryana's free passport scheme.
  Three of the counted failures are fair answers, though: asked about a ₹20,000 Atal pension, it says the most is ₹5,000.
- **The page text in ten of the languages** has not been read by a native speaker.

## How an answer is made

1. **Hide** Aadhaar, phone, PAN and email in the question before it is stored or sent anywhere.
2. **Find** six schemes by meaning (`bge-m3` vectors in Vectorize) and by shared words. All-India schemes and state
   schemes are searched apart and take turns, because look-alike schemes of 36 states would fill the top. A state in the
   question, or the one chosen on the page, removes other states' schemes. That rule is plain code.
3. **Read** the official text of those six schemes and keep the eight closest passages, at most three of one
   scheme. If no state is known, all-India schemes come first.
4. **Answer** with Gemma 4 26B on Workers AI: short claims, each with the numbers of its passages.
5. **Check** each claim. Code first: a cited passage must exist, and every number in the claim must be in it.
   Then the model checks the meaning. A claim that fails is dropped. No claims left means a refusal.

Text from web pages and visitors is always sent as data, and even an answer that obeyed a trick has to pass step 5.

**The government's translations contain wrong numbers.** For example, the Hindi page of PM Jeevan Jyoti Bima gave the
yearly premium as ₹4336; the English page says ₹436. So every translated line is compared with the English one, and
a line whose numbers differ is shown in English instead.

## Limits

Everything runs on free plans. Each visitor can ask 10 new questions a day, and the app stops at 3,500 of the
10,000 free Neurons a day. After that the saved examples, the six steps and a plain word search still work.
Visitors are counted with a hash that changes every day. Questions are never stored.

## Run it

You need Node.js 22.19 or newer, and [uv](https://docs.astral.sh/uv/) for the search experiment.

```sh
npm install
npm run lists         # downloads the official lists, about 20 minutes, one polite request at a time
npm run load:local && npm run dev
```

Search and answers need a Cloudflare account, because the models run there. The steps do not.

| Command | What it does | Neurons |
| --- | --- | --- |
| `npm test`, `npm run typecheck`, `uv run pytest` | All tests | 0 |
| `npm run gate` | Fails if the saved answers got worse (also runs in CI) | 0 |
| `npm run eval:schemes` | Is the right scheme among the six that are read? | about 10 |
| `npm run eval:answers` | Asks the missing test questions, then scores all | about 55 each |
| `npm run eval:retrieval` | The first search experiment, four methods on 97 schemes | about 500 |
| `npm run readme` | Writes the tables above from `results/` | 0 |

[docs/research.md](docs/research.md) has the sources, their terms and what changed along the way.

## Credits

Scheme names and text: [myScheme](https://www.myscheme.gov.in/) by Digital India Corporation, MeitY, Government of India;
its translations are made with Bhashini. Its copyright policy allows reuse with credit if the text stays accurate.
Fonts: the Baloo family by Ek Type, Open Font License. Pictures were drawn for this project.
