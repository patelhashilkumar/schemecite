import { LANGS, QUESTIONS } from "./content.js";
import { check } from "./eligibility.js";
import { STATES, TOPICS, TOTAL } from "./states.js";

// The address after # is the whole state, so the Back button works:
//   #/language/state/topic/scheme/question   #/language/ask   #/language/check
// What people type is never put in the address, so it stays out of the browser history.
const view = document.getElementById("view");
const INDIA = "india";
const PAGE = 24;

/** make("p", { class: "x" }, "text", node, …). Strings are always added as text, never as HTML. */
function make(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (value !== undefined && value !== false && value !== null) node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== undefined && child !== null && child !== false));
  return node;
}
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const picture = (name) => make("img", { src: `/art/${name}.svg`, alt: "", loading: "lazy", width: 320, height: 220 });
const link = (...parts) => `#/${parts.map(encodeURIComponent).join("/")}`;
const plain = (text) => text.normalize("NFC").replace(/[\u200B-\u200D]/g, "").toLowerCase();

// ---------- data ----------

const loaded = new Map();
function load(path) {
  if (!loaded.has(path)) {
    const reply = fetch(path).then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    });
    reply.catch(() => loaded.delete(path)); // so that trying again can work
    loaded.set(path, reply);
  }
  return loaded.get(path);
}
const text = (lang) => load(`/text/${lang}.json`);
const list = async (lang, state) =>
  (await load(`/list/${lang}/${state}.json`)).map(([id, name, topics]) => ({ id, name, topics: topics.map((n) => TOPICS[n]) }));
const scheme = (lang, id) => load(`/api/scheme/${encodeURIComponent(id)}?lang=${lang}`);
const stateName = (lang, key, t) => {
  const state = STATES.find((s) => s.key === key);
  return state ? (state.name[lang] ?? state.name.en) : t.states.Central;
};
const day = (lang, date) => {
  const options = { day: "numeric", month: "long", year: "numeric", numberingSystem: "latn" };
  return new Date(date).toLocaleDateString(`${lang}-IN`, options);
};

// ---------- official text ----------

/** Web addresses become links. Everything else stays text. */
function rich(words) {
  const box = make("span");
  for (const piece of words.split(/(https?:\/\/[^\s“”"<>]+[^\s“”"<>.,;:)])/)) {
    box.append(/^https?:/.test(piece) ? make("a", { href: piece, rel: "noreferrer", dir: "ltr" }, piece) : piece);
  }
  return box;
}

/** Lays out one official passage. The words are untouched; only its heading is left to the page. */
function official(passage, { checklist = false, steps = false } = {}) {
  const english = passage.lang === "en";
  const box = make("div", { class: "official", lang: passage.lang, dir: english ? "ltr" : undefined });
  const lines = passage.text.split("\n").slice(1);
  let open; // the list or table that is still being filled
  const into = (tag, name) => {
    if (open?.tagName !== tag.toUpperCase() || open.className !== name) box.append((open = make(tag, { class: name })));
    return open;
  };
  for (const line of lines) {
    const step = steps && line.match(/^(?:- )?[^\s\d:]{2,12}\s?-?\s?0?(\d{1,2})\s?[:.–-]\s*(.+)$/);
    if (step) {
      into("ol", "path").append(make("li", {}, make("span", { class: "num" }, step[1]), make("span", {}, rich(step[2]))));
    } else if (line.startsWith("- ")) {
      const words = rich(line.slice(2));
      if (checklist) into("ul", "check").append(make("li", {}, make("label", {}, make("input", { type: "checkbox" }), words)));
      else into("ul", "").append(make("li", {}, words));
    } else if (line.includes(" | ")) {
      into("table", "").append(make("tr", {}, line.split(" | ").map((cell) => make("td", {}, rich(cell)))));
    } else {
      open = undefined;
      const title = /[:：]$/.test(line) && line.length < 60;
      box.append(make(title ? "h3" : "p", {}, rich(line)));
    }
  }
  return box;
}

const note = (words) => words && make("p", { class: "note" }, words);

// ---------- page parts ----------

function top(lang, t, path, step) {
  const choose = make(
    "select",
    { "aria-label": t.changeLanguage, onchange: (event) => (location.hash = link(event.target.value, ...path)) },
    Object.entries(LANGS).map(([code, { name }]) => make("option", { value: code, lang: code, selected: code === lang }, name)),
  );
  const bar = make(
    "div",
    { class: "bar" },
    make("a", { class: "brand", href: "#/" }, make("img", { src: "/favicon.svg", alt: "" }), make("span", {}, "SchemeCite")),
    make("nav", { class: "quick" }, make("a", { href: link(lang, "ask") }, t.ask.title), choose),
  );
  const parts = [bar];
  if (step) {
    const targets = [link(), link(lang), ...[1, 2, 3].map((n) => path[n - 1] && link(lang, ...path.slice(0, n)))];
    parts.push(
      make(
        "ol",
        { class: "steps", "aria-label": fill(t.stepOf, { n: step }) },
        t.steps.map((name, n) => {
          const done = n + 1 < step;
          const label = done && targets[n] ? make("a", { href: targets[n] }, name) : name;
          return make("li", { class: done ? "done" : n + 1 === step ? "now" : "", "aria-current": n + 1 === step && "step" }, label);
        }),
      ),
    );
  }
  document.getElementById("top").replaceChildren(...parts);
}

const head = (t, title, back) =>
  make("div", { class: "head" }, make("a", { class: "back", href: back }, make("span", { class: "arrow" }, "←"), t.back), make("h1", { tabindex: "-1" }, title));

const card = (href, art, title, small) =>
  make("li", {}, make("a", { href }, picture(art), make("b", {}, title), small && make("span", { class: "small" }, small)));

function sourceLine(t, lang, { url, fetchedAt }) {
  return make(
    "div",
    { class: "source" },
    make("a", { class: "button", href: url, rel: "noreferrer" }, t.official),
    make("span", {}, fill(t.copied, { date: day(lang, fetchedAt) })),
  );
}

/** Scheme names with a name filter and a "Show more" button. groups: [title, schemes, state][] */
function schemeList(lang, t, topic, groups) {
  const results = make("div", { "aria-live": "polite" });
  const draw = (wanted) => {
    const parts = groups.map(([title, schemes, state]) => {
      const found = wanted ? schemes.filter(({ name, id }) => plain(`${name} ${id}`).includes(wanted)) : schemes;
      if (!found.length) return null;
      const items = make("ul", { class: "names" });
      const more = make("button", { class: "more", type: "button", onclick: () => add() }, t.more);
      let shown = 0;
      const add = () => {
        const next = found.slice(shown, (shown += PAGE));
        items.append(...next.map((s) => make("li", {}, make("a", { href: link(lang, state, topic ?? s.topics[0], s.id) }, picture(topic ?? s.topics[0]), s.name))));
        more.hidden = shown >= found.length;
        if (shown > PAGE) items.children[shown - PAGE].firstChild.focus();
      };
      add();
      return make("section", { class: "group" }, make("h2", {}, title, make("span", { class: "count" }, found.length)), items, more);
    });
    results.replaceChildren(...(parts.some(Boolean) ? parts.filter(Boolean) : [make("p", { class: "answer" }, t.none)]));
  };
  draw("");
  const input = make("input", { type: "search", id: "filter", autocomplete: "off", placeholder: t.filter, "aria-label": t.filter, oninput: () => draw(plain(input.value.trim())) });
  return [make("div", { class: "filter" }, input), results];
}

// ---------- the six steps ----------

function languageStep() {
  document.getElementById("top").replaceChildren();
  return [
    make("div", { class: "parade" }, ["farming", "mother", "study", "pension"].map(picture)),
    make("div", { class: "hello" }, make("h1", { tabindex: "-1" }, "Choose your language"), make("p", {}, make("span", { lang: "hi" }, "अपनी भाषा चुनें"), ` · ${TOTAL.toLocaleString("en-IN")} schemes`)),
    make(
      "nav",
      { class: "langs", "aria-label": "Language" },
      Object.entries(LANGS).map(([code, { name, glyph }]) =>
        make("a", { href: link(code), lang: code }, make("span", { class: "glyph", "aria-hidden": "true" }, glyph), make("span", { class: "langname" }, name)),
      ),
    ),
  ];
}

function stateStep(lang, t) {
  const count = (n) => make("span", { class: "count" }, n);
  const sorted = [...STATES].sort((a, b) => stateName(lang, a.key, t).localeCompare(stateName(lang, b.key, t), lang));
  return [
    make("ul", { class: "cards two big" }, card(link(lang, "ask"), "ask", t.ask.title), card(link(lang, "check"), "check", t.check.title)),
    head(t, t.stateTitle, link()),
    make(
      "ul",
      { class: "states" },
      make("li", { class: "india" }, make("a", { href: link(lang, INDIA) }, t.states.Central)),
      sorted.map(({ key, count: n }) => make("li", {}, make("a", { href: link(lang, key) }, stateName(lang, key, t), count(n)))),
    ),
  ];
}

async function groupsOf(lang, t, state, topic) {
  const pick = async (key) => {
    const schemes = (await list(lang, key)).filter((s) => !topic || s.topics.includes(topic));
    return [stateName(lang, key, t), schemes, key];
  };
  return Promise.all((state === INDIA ? [INDIA] : [state, INDIA]).map(pick));
}

async function needStep(lang, t, state) {
  const groups = await groupsOf(lang, t, state);
  const own = groups[0][1];
  const all = groups.flatMap(([, schemes]) => schemes);
  const cards = TOPICS.filter((topic) => all.some((s) => s.topics.includes(topic))).map((topic) => {
    const n = (schemes) => schemes.filter((s) => s.topics.includes(topic)).length;
    const counts = state === INDIA ? `${n(all)}` : `${stateName(lang, state, t)} ${n(own)} · ${t.states.Central} ${n(all) - n(own)}`;
    return card(link(lang, state, topic), topic, t.topics[topic], counts);
  });
  return [head(t, t.needTitle, link(lang)), make("ul", { class: "cards" }, cards)];
}

async function schemeStep(lang, t, state, topic) {
  return [head(t, t.topics[topic], link(lang, state)), ...schemeList(lang, t, topic, await groupsOf(lang, t, state, topic))];
}

const questionLinks = (lang, t, path, skip) =>
  make(
    "ul",
    { class: skip ? "asks small" : "asks" },
    Object.keys(QUESTIONS).filter((q) => q !== skip).map((q) => make("li", {}, make("a", { href: link(lang, ...path, q) }, picture(`q-${q}`), t.questions[q]))),
  );

const closed = (lang, t, page) => page.closed && make("p", { class: "note closed" }, fill(t.closed, { date: day(lang, page.closed) }));

function banner(lang, t, topic, page) {
  const place = page.states.includes("All") ? t.states.Central : page.states.map((s) => stateName(lang, STATES.find((x) => x.state === s)?.key, t)).join(", ");
  return make("section", { class: "banner" }, picture(topic), make("div", {}, make("p", {}, page.name), make("p", { class: "place" }, place)));
}

async function questionStep(lang, t, state, topic, id) {
  const page = await scheme(lang, id);
  const path = [state, topic, id];
  return [head(t, t.askTitle, link(lang, state, topic)), banner(lang, t, topic, page), closed(lang, t, page), questionLinks(lang, t, path), sourceLine(t, lang, page)];
}

async function answerStep(lang, t, state, topic, id, question) {
  const page = await scheme(lang, id);
  const path = [state, topic, id];
  const named = (part) => page.passages.filter((p) => p.id.split(".").at(-1).startsWith(part));
  const box = (kind, title, passages, options) =>
    passages.length > 0 && make("section", { class: `answer ${kind}` }, title && make("h2", {}, title), passages.map((p) => official(p, options)));

  const used = QUESTIONS[question].flatMap(named);
  let cards;
  if (!used.length) cards = [make("p", { class: "answer" }, t.blank)];
  else if (question === "eligibility") cards = [box("yes", t.can, named("eligibility")), box("no", t.cannot, named("exclusions"))];
  else if (question === "faq") {
    const entry = (p) => make("details", {}, make("summary", { lang: p.lang }, p.text.split("\n")[0]), official(p));
    cards = [make("section", { class: "answer" }, used.map(entry))];
  } else if (question === "apply") {
    // One card for each way to apply. The first line of a passage names it, such as "Online - via CSC".
    const ways = new Map();
    for (const p of used) {
      const [way, first, ...rest] = p.text.split("\n");
      // Many official texts repeat the word "Offline" as their own first line.
      const repeated = rest.length > 0 && first.replace(/\W*$/u, "").length < 12 && /^(online|offline)\W*$/i.test(way);
      const same = ways.get(way) ?? ways.set(way, []).get(way);
      same.push(repeated ? { ...p, text: [way, ...rest].join("\n") } : p);
    }
    const title = (way) => way.replace(/\b(Online|Offline)\b/, (mode) => t.modes[mode]);
    cards = [...ways].map(([way, passages]) => box("", title(way), passages, { steps: true }));
  } else cards = [box("", "", used, { checklist: question === "documents" })];
  if (question === "documents" && used.length) countReady(t, cards[0]);

  const simple = ["benefits", "eligibility", "documents", "apply"].includes(question) && used.length > 0;
  return [
    head(t, t.questions[question], link(lang, ...path)),
    banner(lang, t, topic, page),
    closed(lang, t, page),
    simple && explainer(lang, t, { input: `${t.questions[question]} ${page.name}`.slice(0, 300), scheme: id, section: question }),
    lang !== "en" && used.some((p) => p.partEnglish) && note(t.english),
    ...cards,
    sourceLine(t, lang, page),
    make("h2", { class: "sub" }, t.askMore),
    questionLinks(lang, t, path, question),
  ];
}

function countReady(t, box) {
  const ticks = [...box.querySelectorAll("input")];
  if (!ticks.length) return;
  const ready = make("p", { class: "ready", role: "status" });
  const update = () => (ready.textContent = fill(t.ready, { n: ticks.filter((tick) => tick.checked).length, all: ticks.length }));
  box.addEventListener("change", update);
  box.prepend(make("h2", {}, t.tick));
  box.append(ready);
  update();
}

// ---------- ask ----------

async function askServer(body) {
  const options = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  const response = await fetch("/api/ask", options);
  return response.json();
}

/** Claims with numbered sources. A number opens its passage in the source panel and marks it. */
function showAnswer(lang, t, reply, { panel = true } = {}) {
  const passages = reply.passages ?? [];
  const cards = passages.map((p, i) =>
    make(
      "details",
      { class: "cite", id: `source-${i + 1}`, open: reply.refused || reply.reason ? i === 0 : false },
      make("summary", { lang: p.lang }, make("span", { class: "num" }, i + 1), `${p.schemeName}`),
      p.partEnglish && lang !== "en" && note(t.english),
      official(p),
      sourceLine(t, lang, p),
    ),
  );
  const open = (n) => {
    for (const other of cards) other.classList.toggle("marked", other === cards[n]);
    cards[n].open = true;
    cards[n].scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    cards[n].querySelector("summary").focus({ preventScroll: true });
  };
  const number = (id) => {
    const n = passages.findIndex((p) => p.id === id);
    return n >= 0 && make("button", { class: "ref", type: "button", "aria-label": `${t.ask.sources} ${n + 1}`, onclick: () => open(n) }, n + 1);
  };
  const problem = { wait: t.ask.busy, visitor: t.ask.visitor, budget: t.ask.busy, model: t.ask.busy }[reply.reason] ?? (reply.refused ? t.ask.refused : null);
  return [
    problem
      ? make("p", { class: "note" }, problem)
      : make("section", { class: "answer said" }, make("ul", {}, reply.claims.map(({ text, passageIds }) => make("li", {}, text, " ", panel && passageIds.map(number)))), make("p", { class: "machine" }, t.ask.machine)),
    panel && cards.length > 0 && make("section", { class: "cites" }, make("h2", {}, problem ? t.ask.near : t.ask.sources), cards),
  ].filter(Boolean);
}

/** "Explain in simple words" on an answer page. The full official text is right below it, so no source panel. */
function explainer(lang, t, question) {
  const out = make("div", { role: "status" });
  const button = make("button", { class: "button simple", type: "button" }, t.ask.simple);
  button.addEventListener("click", async () => {
    button.disabled = true;
    out.replaceChildren(make("p", { class: "note" }, t.ask.wait));
    try {
      out.replaceChildren(...showAnswer(lang, t, await askServer({ ...question, lang }), { panel: false }));
      button.hidden = true;
    } catch {
      out.replaceChildren(make("p", { class: "note" }, t.failed));
      button.disabled = false;
    }
  });
  return make("div", { class: "explain" }, button, out);
}

async function askPage(lang, t) {
  const examples = (await load("/examples.json").catch(() => ({})))[lang] ?? [];
  const out = make("div", { class: "out", role: "status" });
  const input = make("textarea", { id: "ask", rows: 2, maxlength: 300, required: true, "aria-describedby": "ask-hint" });
  const button = make("button", { class: "button" }, t.ask.send);
  const sorted = [...STATES].sort((a, b) => stateName(lang, a.key, t).localeCompare(stateName(lang, b.key, t), lang));
  const state = make("select", { id: "ask-state", onchange: () => (chosenState = state.value) },
    make("option", { value: "" }, t.states.Central),
    sorted.map((s) => make("option", { value: s.state, selected: s.state === chosenState }, stateName(lang, s.key, t))));
  const form = make(
    "form",
    { class: "find" },
    make("label", { for: "ask-state" }, t.check.state),
    make("div", {}, state),
    make("label", { for: "ask" }, t.ask.label),
    make("div", {}, input, button),
    make("p", { id: "ask-hint" }, t.ask.hint),
  );
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const words = input.value.trim();
    if (!words || button.disabled) return;
    button.disabled = true;
    out.replaceChildren(make("p", { class: "note" }, t.ask.wait));
    try {
      const reply = await askServer({ input: words, lang, state: state.value || undefined });
      out.replaceChildren(...(reply.passages ? showAnswer(lang, t, reply) : [make("p", { class: "note" }, t.failed)]));
    } catch {
      out.replaceChildren(make("p", { class: "note" }, t.failed));
    }
    button.disabled = false;
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) (event.preventDefault(), form.requestSubmit());
  });
  // Saved answers: they cost nothing and still work when today's free limit is used up.
  const chips = examples.map(({ input: words, ...reply }) =>
    make("li", {}, make("button", { type: "button", onclick: () => ((input.value = words), out.replaceChildren(...showAnswer(lang, t, reply)), out.scrollIntoView({ block: "nearest" })) }, words)),
  );
  return [head(t, t.ask.title, link(lang)), form, chips.length > 0 && make("div", { class: "examples" }, make("h2", {}, t.ask.examples), make("ul", {}, chips)), out];
}

// ---------- check what I can get ----------

async function checkPage(lang, t) {
  const c = t.check;
  const names = new Map();
  for (const key of [INDIA, "gujarat", "punjab"]) for (const s of await list(lang, key)) names.set(s.id, { ...s, state: key });
  const number = (name, label, max, value) =>
    make("label", {}, label, make("input", { type: "number", name, min: 0, max, value, required: true, inputmode: "numeric" }));
  const tick = (name, label) => make("label", { class: "tick" }, make("input", { type: "checkbox", name }), label);
  const radio = (value, label, checked) => make("label", { class: "tick" }, make("input", { type: "radio", name: "place", value, checked }), label);
  const out = make("div", { role: "status" });
  const form = make(
    "form",
    { class: "form" },
    make("p", { class: "note" }, c.intro),
    make("div", { class: "grid" }, number("age", c.age, 120), number("income", c.income, 100000000), number("disability", c.disability, 100, 0),
      make("label", {}, c.state, make("select", { name: "state" }, ["gujarat", "punjab"].map((key) => make("option", { value: key }, stateName(lang, key, t))), make("option", { value: "other" }, c.other)))),
    make("div", { class: "ticks" }, radio("village", c.village, true), radio("city", c.city), tick("woman", c.woman), tick("widow", c.widow), tick("bpl", c.bpl), tick("tax", c.tax), tick("gas", c.gas)),
    make("button", { class: "button" }, c.show),
  );
  const why = { age: c.age, income: c.income, state: c.state, widow: c.widow, disability: c.disability, bpl: c.bpl, tax: c.tax, gas: c.gas, woman: c.woman };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const on = (name) => data.has(name);
    const visitor = { age: Number(data.get("age")), income: Number(data.get("income")), disability: Number(data.get("disability")), state: data.get("state"), city: data.get("place") === "city", woman: on("woman") || on("widow"), widow: on("widow"), bpl: on("bpl"), tax: on("tax"), gas: on("gas") };
    const results = check(visitor).filter(({ id }) => names.has(id));
    const row = ({ id, reasons }) => {
      const s = names.get(id);
      return make("li", {}, make("a", { href: link(lang, s.state, s.topics[0], id, "eligibility") }, picture(s.topics[0]), make("span", {}, s.name, reasons.length > 0 && make("small", {}, `${c.why}: ${reasons.map((r) => why[r]).join(", ")}`))));
    };
    const yes = results.filter((r) => !r.reasons.length);
    const no = results.filter((r) => r.reasons.length);
    out.replaceChildren(
      ...[[c.may, yes], [c.not, no]].filter(([, rows]) => rows.length).map(([title, rows]) => make("section", { class: "group" }, make("h2", { tabindex: "-1" }, title, make("span", { class: "count" }, rows.length)), make("ul", { class: "names" }, rows.map(row)))),
      make("p", { class: "note" }, t.disclaimer),
    );
    out.querySelector("h2")?.focus();
  });
  return [head(t, c.title, link(lang)), form, out];
}

// ---------- routes ----------

let turn = 0;
let chosenState = ""; // from the state step, so that the ask page starts with it
let started = false;

async function show() {
  const mine = ++turn;
  const [lang, ...path] = location.hash.slice(2).split("/").map((part) => { try { return decodeURIComponent(part); } catch { return ""; } });
  if (!Object.hasOwn(LANGS, lang)) return paint(languageStep(), "en", [["en", await text("en")], ["hi", await text("hi")]], true);
  const [state, topic, id, question] = path;
  const goodState = state === INDIA || STATES.some((s) => s.key === state);
  if (goodState) chosenState = STATES.find((s) => s.key === state)?.state ?? "";
  const goodTopic = goodState && TOPICS.includes(topic);
  let t;
  let content;
  try {
    t = await text(lang);
    if (mine !== turn) return;
    if (state === "ask") (top(lang, t, ["ask"]), (content = askPage(lang, t)));
    else if (state === "check") (top(lang, t, ["check"]), (content = checkPage(lang, t)));
    else if (goodTopic && id && Object.hasOwn(QUESTIONS, question ?? "")) (top(lang, t, path.slice(0, 4), 6), (content = answerStep(lang, t, state, topic, id, question)));
    else if (goodTopic && id) (top(lang, t, path.slice(0, 3), 5), (content = questionStep(lang, t, state, topic, id)));
    else if (goodTopic) (top(lang, t, path.slice(0, 2), 4), (content = schemeStep(lang, t, state, topic)));
    else if (goodState) (top(lang, t, [state], 3), (content = needStep(lang, t, state)));
    else (top(lang, t, [], 2), (content = stateStep(lang, t)));
    const slow = setTimeout(() => mine === turn && view.replaceChildren(make("p", { class: "note", role: "status" }, "…")), 400);
    content = await content.finally?.(() => clearTimeout(slow)) ?? (clearTimeout(slow), await content);
  } catch {
    const back = link(lang, ...path.slice(0, -1).filter(Boolean));
    content = t ? [head(t, t.failed, back)] : [make("p", { class: "note" }, "This did not load. Check your connection and try again.")];
  }
  if (mine === turn) paint(content, lang, t ? [[lang, t]] : [], false);
}

function paint(content, lang, notes, welcome) {
  document.documentElement.lang = lang;
  document.documentElement.dir = LANGS[lang].dir ?? "ltr";
  document.body.classList.toggle("welcome", welcome);
  view.replaceChildren(...content.flat().filter(Boolean));
  document.getElementById("foot").replaceChildren(...notes.map(([code, t]) => make("p", { lang: code }, t.disclaimer)));
  scrollTo(0, 0);
  if (started) view.querySelector("h1")?.focus({ preventScroll: true }); // tells screen readers the step changed
  started = true;
}

addEventListener("hashchange", show);
show();
