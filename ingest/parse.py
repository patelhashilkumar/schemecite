"""Turn the saved sources in data/raw into data/passages.jsonl.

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

BLOCKS = {"div", "p", "li", "ol", "ul", "table", "tr", "br", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6"}


def block_text(node: Tag) -> str:
    """Text of an HTML block: one line per paragraph, list item or table row."""

    def walk(tag: Tag) -> str:
        if tag.name == "tr":
            cells = (" ".join(walk(cell).split()) for cell in tag.find_all(["td", "th"]))
            return "\n" + " | ".join(cells) + "\n"
        text = "".join(
            str(child) if isinstance(child, NavigableString) else walk(child) for child in tag.children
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


def load_passages() -> list[dict]:
    passages = []
    for source in json.loads(SOURCES.read_text(encoding="utf-8")):
        parts = parse_myscheme((DATA / source["file"]).read_text(encoding="utf-8"))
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
