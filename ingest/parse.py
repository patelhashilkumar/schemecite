"""Turn the saved sources in data/raw and data/ocr into data/passages.jsonl.

Usage: uv run python -m ingest.parse

The wording is never changed. Only layout is: spaces, line breaks, list dashes and table bars.
"""

import json
import re
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString, Tag

DATA = Path(__file__).parents[1] / "data"
SOURCES = Path(__file__).parent / "sources.json"
PASSAGES = DATA / "passages.jsonl"

# Five passages go to the answer model. Longer ones would break the Neuron budget in PLAN.md.
LIMIT = 1500

# (name inside the passage id, section, text)
Part = tuple[str, str, str]

MYSCHEME_SECTIONS = {
    "details": "other",
    "benefits": "benefits",
    "eligibility": "eligibility",
    "exclusions": "eligibility",
    "application-process": "apply",
    "documents-required": "documents",
}

# Row labels on wcd.gujarat.gov.in differ slightly from page to page, so match the word that stays.
DEPARTMENT_LABELS = [
    ("આવક મર્યાદા|લાભાર્થીનો પ્રકાર|પાત્રતા", "eligibility"),
    ("મળતી સહાય", "benefits"),
    ("પ્રક્રિયા", "apply"),
    ("પુરાવા", "documents"),
    ("ઉદ્દેશ|કચેરી", "other"),
]

# Headings in the Jan Suraksha Hindi rules. None = bank and insurer paperwork, left out on purpose.
RULE_HEADINGS = [
    ("योजना का विवरण", ("about", "other")),
    ("आवरण का क्षेत्र|कवरेज का विस्तार", ("coverage", "eligibility")),
    ("नामांकन का तरीका|भर्ती अवधि", ("enrolment", "apply")),
    ("भर्ती की पद्धति", ("enrolment-method", "apply")),
    ("लाभ[:ः]", ("benefits", "benefits")),
    ("प्रीमियम:", ("premium", "other")),
    ("पात्रता शर्तें|पात्रता की शर्ते", ("eligibility", "eligibility")),
    ("आवरण की समाप्ति|बीमा का समापन", ("ending", "other")),
    ("मास्टर|प्रशासन:|प्रबंधन:|प्रीमियम का औचित्य|प्रीमियम का विनियोजन", None),
]
LIST_ITEM = re.compile(r"\(?(?:[0-9]+|[कखगघ]|ए|बी|सी)\s*[).|-]")

BLOCKS = {"div", "p", "li", "ol", "ul", "table", "tr", "br", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6"}


def block_text(node: Tag) -> str:
    """Text of an HTML block: one line per paragraph, list item or table row."""

    def walk(tag: Tag) -> str:
        if tag.name == "tr":
            cells = (" ".join(walk(cell).split()) for cell in tag.find_all(["td", "th"]))
            return "\n" + " | ".join(cells) + "\n"
        text = "".join(
            str(child) if isinstance(child, NavigableString) else walk(child)
            for child in tag.children
        )
        if tag.name == "li":
            return f"\n- {text.strip()}\n"
        return f"\n{text}\n" if tag.name in BLOCKS else text

    lines = (" ".join(line.replace("\ufeff", "").split()) for line in walk(node).splitlines())
    return "\n".join(line for line in lines if line and line != "-")


def split_long(part: Part) -> list[Part]:
    """Split at line ends, or sentence ends in a very long paragraph. Every piece repeats the heading, so "Exclusions" is never lost."""
    name, section, text = part
    if len(text) <= LIMIT:
        return [part]
    heading, *paragraphs = text.split("\n")
    room = LIMIT - len(heading) - 1
    # A single paragraph that is too long is cut after a full stop.
    lines = [
        line
        for paragraph in paragraphs
        for line in ([paragraph] if len(paragraph) <= room else re.split(r"(?<=[.।])\s+", paragraph))
    ]
    pieces, current = [], heading
    for line in lines:
        if len(current) + 1 + len(line) > LIMIT and current != heading:
            pieces.append(current)
            current = heading
        current += "\n" + line
    pieces.append(current)
    return [(name if n == 1 else f"{name}-{n}", section, piece) for n, piece in enumerate(pieces, 1)]


def parse_myscheme(html: str) -> list[Part]:
    page = BeautifulSoup(html, "html.parser")
    parts: list[Part] = []
    for block_id, section in MYSCHEME_SECTIONS.items():
        if block := page.find(id=block_id):
            text = block_text(block)
            if "\n" in text:  # only a heading means the site left this section blank
                parts += split_long((block_id, section, text))
    if faqs := page.find(id="faqs"):
        questions = {block_text(p) for p in faqs.find_all("p")}
        answers: list[list[str]] = []
        for line in block_text(faqs).split("\n"):
            if line in questions:
                answers.append([line])
            elif answers:
                answers[-1].append(line)
        for number, lines in enumerate(answers, 1):
            parts += split_long((f"faq-{number}", "other", "\n".join(lines)))
    return parts


def parse_department_table(html: str) -> list[Part]:
    sections: dict[str, list[str]] = {}
    for row in BeautifulSoup(html, "html.parser").find_all("tr"):
        cells = [" ".join(block_text(cell).split()) for cell in row.find_all("td")]
        if len(cells) != 2 or not cells[0] or cells[1] in ("", "-"):
            continue  # the scheme's name, or a row the department left empty
        label = cells[0].rstrip("ઃ: ")
        for pattern, section in DEPARTMENT_LABELS:
            if re.search(pattern, label):
                sections.setdefault(section, []).append(f"{label}: {cells[1]}")
                break
        else:
            raise ValueError(f"unknown row label: {label}")
    return [p for name, lines in sections.items() for p in split_long((name, name, "\n".join(lines)))]


def parse_rules(text: str) -> list[Part]:
    parts: list[tuple[tuple[str, str] | None, list[str]]] = [(None, [])]
    preamble: list[str] = []
    for line in filter(None, map(str.strip, text.splitlines())):
        for pattern, target in RULE_HEADINGS:
            if re.match(rf"(?:[0-9]+\.\s*)?(?:{pattern})", line):
                parts.append((target, preamble + [line]))
                preamble = []
                break
        else:
            lines = parts[-1][1]
            if len(parts) == 1:
                preamble.append(line)
            elif LIST_ITEM.match(line) or lines[-1].endswith(("।", ":", ";", "|")):
                lines.append(line)
            else:
                lines[-1] += " " + line  # the PDF only wrapped the line here
    return [p for target, lines in parts if target for p in split_long((*target, "\n".join(lines)))]


PARSERS = {"myscheme": parse_myscheme, "department-table": parse_department_table, "rules": parse_rules}


def load_passages() -> list[dict]:
    passages = []
    for source in json.loads(SOURCES.read_text(encoding="utf-8")):
        parts = PARSERS[source["format"]]((DATA / source["file"]).read_text(encoding="utf-8"))
        for name, section, text in parts:
            passages.append(
                {
                    "id": f"{source['schemeId']}.{source['lang']}.{name}",
                    "schemeId": source["schemeId"],
                    "schemeName": source["schemeName"],
                    "state": source["state"],
                    "section": section,
                    "lang": source["lang"],
                    "text": text,
                    "url": source["url"],
                    "fetchedAt": source["fetchedAt"],
                }
            )
    return passages


def main() -> None:
    passages = load_passages()
    lines = (json.dumps(passage, ensure_ascii=False) + "\n" for passage in passages)
    PASSAGES.write_text("".join(lines), encoding="utf-8", newline="\n")
    print(f"{len(passages)} passages from {len({p['schemeId'] for p in passages})} schemes")


if __name__ == "__main__":
    main()
