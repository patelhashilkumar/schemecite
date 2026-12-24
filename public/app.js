import { LANGS, QUESTIONS, SCHEMES, TEXT, TOPICS } from "./content.js";

// The address after # is the whole state: #/language/topic/scheme/question. So the Back button works.
const view = document.getElementById("view");
const SECTION = { benefits: "benefits", eligibility: "eligibility", documents: "documents", apply: "apply" };
const COMMON = new Set("a an and are can do does for from get how i if in is it me my not of on or the to what when where who will with".split(" "));
let query = ""; // never put in the address, so it stays out of the browser history

/** make("p", { class: "x" }, "text", node, …). Strings are always added as text, never as HTML. */
function make(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (value !== undefined && value !== false) node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.filter((child) => child !== undefined && child !== null));
  return node;
}
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const picture = (name) => make("img", { src: `/art/${name}.svg`, alt: "" });
const link = (...parts) => `#/${parts.join("/")}`;

let schemes;
async function loadSchemes() {
  schemes ??= await fetch("/data/schemes.json").then((response) => {
    if (!response.ok) throw new Error(response.status);
    return response.json();
  });
  return schemes;
}

// ---------- official text ----------

/** Lay out one official passage. The words are untouched; only its heading is left to the page. */
function official(text, { checklist = false, keepFirst = false, wanted } = {}) {
  const box = make("div", { class: "official", lang: "en" });
  const [heading, ...rest] = text.split("\n");
  const lines = keepFirst ? [heading, ...rest] : rest.filter((line, n) => !(n < 2 && line === heading));
  let list; // the list or table that is still being filled
  const into = (tag, name) => {
    if (list?.tagName !== tag.toUpperCase() || list.className !== name) box.append((list = make(tag, { class: name })));
    return list;
  };
  for (const [n, line] of lines.entries()) {
    const step = line.match(/^Step ?0?(\d+) ?:\s*(.*)$/);
    if (line.startsWith("- ")) {
      const words = rich(line.slice(2), wanted);
      if (checklist) into("ul", "check").append(make("li", {}, make("label", {}, make("input", { type: "checkbox" }), words)));
      else into("ul", "").append(make("li", {}, words));
    } else if (step) {
      into("ol", "path").append(make("li", {}, make("span", { class: "num" }, step[1]), make("span", {}, rich(step[2], wanted))));
    } else if (line.includes(" | ")) {
      into("table", "").append(make("tr", {}, ...line.split(" | ").map((cell) => make("td", {}, rich(cell, wanted)))));
    } else {
      list = undefined;
      const tag = n === 0 && /^(Online|Offline)\b.{0,12}$/.test(line);
      const title = line.endsWith(":") && line.length < 60;
      box.append(make(title ? "h3" : "p", { class: tag ? "tag" : undefined }, rich(line, wanted)));
    }
  }
  return box;
}

/** Text with web addresses as links and, in search results, the searched words marked. */
function rich(text, wanted) {
  const box = make("span");
  for (const piece of text.split(/(https?:\/\/[^\s“”"]+)/)) {
    if (/^https?:/.test(piece)) box.append(make("a", { href: piece, rel: "noreferrer" }, piece));
    else if (!wanted) box.append(piece);
    else for (const word of piece.split(/([\p{L}\p{N}\p{M}]+)/u)) box.append(wanted.has(word.toLowerCase()) ? make("mark", {}, word) : word);
  }
  return box;
}

// ---------- page parts ----------

function top(lang, path, step) {
  const t = TEXT[lang];
  const [topic, scheme, question] = path;
  const targets = [link(), link(lang), topic && link(lang, topic), scheme && link(lang, topic, scheme)];
  const bar = make(
    "div",
    { class: "bar" },
    make("a", { class: "brand", href: "#/" }, make("img", { src: "/favicon.svg", alt: "" }), make("span", {}, "SchemeCite")),
    make(
      "nav",
      { class: "switch", "aria-label": t.changeLanguage },
      ...Object.entries(LANGS).map(([code, { name }]) =>
        make("a", { href: link(code, ...path.filter(Boolean)), lang: code, "aria-current": code === lang && "true" }, name),
      ),
    ),
  );
  const steps = make(
    "ol",
    { class: "steps", "aria-label": fill(t.stepOf, { n: step }) },
    ...t.steps.map((name, n) => {
      const done = n + 1 < step;
      const label = done && targets[n] ? make("a", { href: targets[n] }, name) : name;
      return make("li", { class: done ? "done" : n + 1 === step ? "now" : "", "aria-current": n + 1 === step && "step" }, label);
    }),
  );
  document.getElementById("top").replaceChildren(bar, steps);
}

const head = (t, title, back) =>
  make("div", { class: "head" }, make("a", { class: "back", href: back }, "← ", t.back), make("h1", { tabindex: "-1" }, title));

function money(lang, id) {
  const { fact, about } = SCHEMES[id];
  return make("p", { class: "money" }, make("strong", {}, fact.amount.replace("lakh", TEXT[lang].lakh)), make("span", {}, about[lang]));
}

const banner = (lang, id) =>
  make("section", { class: "banner" }, picture(id), make("div", {}, make("p", {}, SCHEMES[id].name[lang]), money(lang, id)));

const questions = (lang, topic, id, skip) =>
  make(
    "ul",
    { class: skip ? "asks small" : "asks" },
    ...QUESTIONS.filter((q) => q !== skip).map((q) =>
      make("li", {}, make("a", { href: link(lang, topic, id, q) }, picture(`q-${q}`), TEXT[lang].questions[q])),
    ),
  );

function source(t, lang, { url, fetchedAt }) {
  const date = new Date(fetchedAt).toLocaleDateString(`${lang}-IN`, { day: "numeric", month: "long", year: "numeric" });
  return make("div", { class: "source" }, make("a", { class: "button", href: url }, t.official), make("span", {}, fill(t.copied, { date })));
}

// ---------- the five steps ----------

function languageStep() {
  document.getElementById("top").replaceChildren();
  return [
    make("div", { class: "parade" }, ...["pm-kisan", "pmjjby", "mysy", "apy"].map(picture)),
    make(
      "div",
      { class: "hello" },
      make("h1", { tabindex: "-1" }, "Choose your language"),
      make("p", {}, make("span", { lang: "hi" }, "अपनी भाषा चुनें"), " · ", make("span", { lang: "gu" }, "તમારી ભાષા પસંદ કરો")),
    ),
    make(
      "nav",
      { class: "langs", "aria-label": "Language" },
      ...Object.entries(LANGS).map(([code, { name, glyph, pick }]) =>
        make(
          "a",
          { href: link(code), lang: code },
          make("span", { class: "glyph", "aria-hidden": "true" }, glyph),
          make("span", { class: "langname" }, name),
          make("span", { class: "pick" }, pick),
        ),
      ),
    ),
  ];
}

function needStep(lang) {
  const t = TEXT[lang];
  const cards = Object.entries(TOPICS).map(([topic, ids]) =>
    make("li", {}, make("a", { href: link(lang, topic) }, picture(ids[0]), make("b", {}, t.topics[topic]))),
  );
  return [head(t, t.needTitle, link()), make("ul", { class: "cards" }, ...cards), searchBox(lang)];
}

function schemeStep(lang, topic) {
  const t = TEXT[lang];
  const cards = TOPICS[topic].map((id) =>
    make("li", {}, make("a", { href: link(lang, topic, id) }, picture(id), make("b", {}, SCHEMES[id].name[lang]), money(lang, id))),
  );
  return [head(t, t.schemeTitle, link(lang)), make("ul", { class: "cards two" }, ...cards)];
}

function questionStep(lang, topic, id) {
  const t = TEXT[lang];
  return [head(t, t.askTitle, link(lang, topic)), banner(lang, id), questions(lang, topic, id)];
}

async function answerStep(lang, topic, id, question) {
  const t = TEXT[lang];
  const scheme = (await loadSchemes())[id];
  const named = (part) => scheme.passages.filter((p) => p.id.split(".")[2].replace(/-\d+$/, "") === part);
  const card = (kind, title, passages, options) =>
    make("section", { class: `answer ${kind}` }, title && make("h2", {}, title), ...passages.map((p) => official(p.text, options)));

  let cards;
  if (question === "eligibility") {
    cards = [card("yes", t.can, named("eligibility"))];
    if (named("exclusions").length) cards.push(card("no", t.cannot, named("exclusions")));
  } else if (question === "faq") {
    const entry = (p) => {
      const [ask, ...reply] = p.text.split("\n");
      return make("details", {}, make("summary", { lang: "en" }, ask), official(reply.join("\n"), { keepFirst: true }));
    };
    cards = [make("section", { class: "answer" }, ...named("faq").map(entry))];
  } else if (question === "about") {
    cards = [card("", "", named("details"))];
  } else {
    const passages = scheme.passages.filter((p) => p.section === SECTION[question]);
    cards = passages.length ? [card("", "", passages, { checklist: question === "documents" })] : [make("p", { class: "answer" }, t.blank)];
    if (question === "documents") countReady(t, cards[0]);
  }
  const notes = [t.english, question === "apply" && t.missing[SCHEMES[id].missing]].filter(Boolean);
  return [
    head(t, t.questions[question], link(lang, topic, id)),
    banner(lang, id),
    ...notes.map((note) => make("p", { class: "note" }, note)),
    ...cards,
    source(t, lang, scheme),
    make("h2", { class: "sub" }, t.askMore),
    questions(lang, topic, id, question),
  ];
}

/** Ticks are kept only while the page is open. */
function countReady(t, card) {
  const boxes = [...card.querySelectorAll("input")];
  if (!boxes.length) return;
  const count = make("p", { class: "ready", role: "status" });
  const update = () => (count.textContent = fill(t.ready, { n: boxes.filter((box) => box.checked).length, all: boxes.length }));
  card.addEventListener("change", update);
  card.prepend(make("h2", {}, t.tick));
  card.append(count);
  update();
}

// ---------- search by words ----------

function searchBox(lang) {
  const t = TEXT[lang];
  const input = make("input", { id: "q", type: "search", maxlength: "300", autocomplete: "off", required: true });
  input.value = query;
  const submit = (event) => {
    event.preventDefault();
    if (!input.value.trim()) return;
    query = input.value.trim();
    if (location.hash === link(lang, "search")) show();
    else location.hash = link(lang, "search");
  };
  return make(
    "form",
    { class: "find", role: "search", onsubmit: submit },
    make("label", { for: "q" }, t.searchTitle),
    make("div", {}, input, make("button", { class: "button" }, t.search)),
    make("p", {}, t.searchHint),
  );
}

async function searchPage(lang) {
  const t = TEXT[lang];
  const parts = (title, ...rest) => [head(t, title, link(lang)), ...rest, searchBox(lang)];
  if (!query) return parts(t.searchTitle);
  const response = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input: query }),
  });
  if (response.status === 400) return parts(t.none);
  if (!response.ok) return parts(t.busy);
  const { results } = await response.json();
  if (!results.length) return parts(t.none);
  const wanted = new Set((query.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).filter((word) => !COMMON.has(word)));
  const hits = results.map(({ passage }) => {
    const topic = Object.keys(TOPICS).find((key) => TOPICS[key].includes(passage.schemeId));
    return make(
      "section",
      { class: "answer hit" },
      make("h2", {}, make("a", { href: link(lang, topic, passage.schemeId) }, SCHEMES[passage.schemeId].name[lang])),
      official(passage.text, { keepFirst: true, wanted }),
      make("div", { class: "source" }, make("a", { href: passage.url }, t.official)),
    );
  });
  return parts(t.found, t.english ? make("p", { class: "note" }, t.english) : "", ...hits);
}

// ---------- showing the right step ----------

let turn = 0;
async function show() {
  const mine = ++turn;
  const [lang, topic, id, question] = location.hash.split("/").slice(1);
  if (!Object.hasOwn(LANGS, lang ?? "")) return paint(languageStep(), "en", true);

  const t = TEXT[lang];
  const goodTopic = Object.hasOwn(TOPICS, topic ?? "");
  const goodScheme = goodTopic && TOPICS[topic].includes(id);
  let content;
  if (topic === "search") {
    top(lang, ["search"], 2);
    content = searchPage(lang);
  } else if (goodScheme && QUESTIONS.includes(question)) {
    top(lang, [topic, id, question], 5);
    content = answerStep(lang, topic, id, question);
  } else if (goodScheme) {
    top(lang, [topic, id], 4);
    content = questionStep(lang, topic, id);
  } else if (goodTopic) {
    top(lang, [topic], 3);
    content = schemeStep(lang, topic);
  } else {
    top(lang, [], 2);
    content = needStep(lang);
  }
  try {
    content = await content;
  } catch {
    content = [head(t, t.failed, link(lang))];
  }
  if (mine === turn) paint(content, lang, false);
}

function paint(content, lang, welcome) {
  document.documentElement.lang = lang;
  document.body.classList.toggle("welcome", welcome);
  view.replaceChildren(...content.filter(Boolean));
  const lines = welcome ? Object.keys(LANGS) : [lang];
  document
    .getElementById("foot")
    .replaceChildren(...lines.map((code) => make("p", { lang: code }, TEXT[code].disclaimer)));
  scrollTo(0, 0);
  if (started) view.querySelector("h1").focus({ preventScroll: true }); // tells screen readers the step changed
  started = true;
}
let started = false;

addEventListener("hashchange", show);
show();
