const SECTIONS = {
  benefits: "What you get",
  eligibility: "Who can and cannot apply",
  documents: "Documents",
  apply: "How to apply",
  other: "More details",
};
// Too common to be worth highlighting. The search itself still uses every word.
const COMMON = new Set("a an and are can do does for from get how i if in is it me my not of on or the to what when where who will with".split(" "));

const form = document.getElementById("form");
const input = document.getElementById("q");
const status = document.getElementById("status");
const results = document.getElementById("results");
let latest = 0;

const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

// Passages and queries are only ever added as text, never as HTML.
function highlighted(text, query) {
  const wanted = new Set((query.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).filter((word) => !COMMON.has(word)));
  const box = make("p", "passage");
  for (const piece of text.split(/([\p{L}\p{N}\p{M}]+)/u)) {
    box.append(wanted.has(piece.toLowerCase()) ? make("mark", "", piece) : piece);
  }
  return box;
}

function card({ passage }, query) {
  const item = make("li");
  const text = highlighted(passage.text, query);
  text.lang = passage.lang;
  item.append(make("h2", "", passage.schemeName), make("p", "section", SECTIONS[passage.section]), text);
  if (passage.text.length > 420) {
    text.classList.add("short");
    const more = make("button", "more", "Show the full passage");
    more.type = "button";
    more.setAttribute("aria-expanded", "false");
    more.addEventListener("click", () => {
      const short = text.classList.toggle("short");
      more.textContent = short ? "Show the full passage" : "Show less";
      more.setAttribute("aria-expanded", String(!short));
    });
    item.append(more);
  }
  const link = make("a", "", "Read the official page");
  link.href = passage.url;
  const date = new Date(passage.fetchedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const source = make("p", "source");
  source.append(link, `. Copied on ${date}.`);
  item.append(source);
  return item;
}

async function run(query) {
  const turn = ++latest;
  status.textContent = "Searching…";
  results.replaceChildren();
  let message;
  let found = [];
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: query }),
    });
    const body = await response.json();
    found = body.results ?? [];
    message = body.message;
  } catch {
    message = "Could not reach the search. Check your connection and try again.";
  }
  if (turn !== latest) return; // a newer search has started
  if (message) {
    status.textContent = message;
  } else if (found.length === 0) {
    status.textContent = "None of the 7 schemes here use those words. Try other words, in English.";
  } else {
    status.textContent = found.length === 1 ? "1 passage" : `${found.length} closest passages`;
    results.append(...found.map((result) => card(result, query)));
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (input.value.trim()) run(input.value.trim());
});
document.getElementById("examples").addEventListener("click", (event) => {
  if (event.target.matches("button")) {
    input.value = event.target.textContent;
    run(input.value);
  }
});
