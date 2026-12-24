"""Trim a saved scheme page to its scheme text, so the repo holds no scripts, keys or site design.

Usage: uv run python -m ingest.snapshot saved-page.html data/raw/name.html

myScheme fills its pages with JavaScript, so save the page from a browser after it has loaded
("Save page as"). A plain download has no scheme text and is refused.
"""

import sys
from pathlib import Path

from bs4 import BeautifulSoup

KEEP_ATTRIBUTES = {"id", "href"}


def trim(html: str) -> str:
    page = BeautifulSoup(html, "html.parser")
    out = BeautifulSoup("", "html.parser")
    blocks = page.select("div.pt-10[id]") or page.select("div.schemedetails_con")
    if not blocks:
        raise ValueError("no scheme text found: was the page fully loaded before saving?")
    if page.h1:
        blocks.insert(0, page.h1)
    for block in blocks:
        for tag in block.find_all(["script", "style", "svg", "img", "iframe"]):
            tag.decompose()
        for tab in block.select('div[class~="capitalize"][class~="hover:cursor-pointer"]'):
            if "border-green-600" not in tab["class"]:
                tab.replace_with(
                    page.new_tag("meta", attrs={"content": tab.get_text(strip=True), "name": "missing-tab"})
                )
        for tag in [block, *block.find_all(True)]:
            if tag.name != "meta":
                tag.attrs = {k: v for k, v in tag.attrs.items() if k in KEEP_ATTRIBUTES}
        out.append(block.extract())
        out.append("\n")
    return str(out)


if __name__ == "__main__":
    source, target = map(Path, sys.argv[1:3])
    target.write_text(trim(source.read_text(encoding="utf-8")), encoding="utf-8", newline="\n")
