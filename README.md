# SchemeCite

Every Indian central and state government scheme, in 13 languages, with the official words behind each answer.

**Live:** <https://schemecite.your-people.workers.dev>

![SchemeCite: choose a language, a state and a need](docs/screenshot.png)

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
<!-- /results -->

## What fails

<!-- fails -->
<!-- /fails -->

## How an answer is made

1. **Hide** Aadhaar, phone, PAN and email in the question before it is stored or sent anywhere.
2. **Find** the closest four schemes out of all of them by meaning (`bge-m3` vectors in Vectorize). A state in the
   question, or the one chosen on the page, removes other states' schemes. That rule is plain code.
3. **Read** the official text of those four schemes and keep the five closest passages.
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
| `npm run eval:schemes` | Is the right scheme among the four that are read? | about 10 |
| `npm run eval:answers` | Asks the missing test questions, then scores all | about 50 each |
| `npm run eval:retrieval` | The first search experiment, four methods on 97 schemes | about 500 |
| `npm run readme` | Writes the tables above from `results/` | 0 |

`PLAN.md` is the plan this followed and [docs/research.md](docs/research.md) has the sources, their terms and what
changed from the plan.

## Credits

Scheme names and text: [myScheme](https://www.myscheme.gov.in/) by Digital India Corporation, MeitY, Government of India;
its translations are made with Bhashini. Its copyright policy allows reuse with credit if the text stays accurate.
Fonts: the Baloo family by Ek Type, Open Font License. Pictures were drawn for this project.
