"""Write the database of the search experiment: 100 schemes, cut into passages.

Usage: npm run eval:load     only sources marked publicReuse in sources.json
"""

import json
import sys
from pathlib import Path

from ingest.parse import DATA, SOURCES, load_passages
from ingest.text import normalise

SCHEMA = Path(__file__).parent / "schema.sql"
CATALOG = Path(__file__).parent / "catalog.json"
STATES = {"Central": "", "Gujarat": "Gujarat गुजरात ગુજરાત", "Punjab": "Punjab पंजाब પંજાબ"}


def quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def all_names(passage: dict, catalog: dict) -> str:
    """Official name, the short names in three languages, and the state. Search looks here too, so a
    Hindi or Gujarati question can match by name even though the official text is English."""
    short = catalog.get(passage["schemeId"], {}).get("name", {})
    return " / ".join(filter(None, [passage["schemeName"], *short.values(), STATES[passage["state"]]]))


def seed_sql(passages: list[dict]) -> str:
    # One INSERT per row: D1 refuses any single statement over 100 KB.
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    lines = [SCHEMA.read_text(encoding="utf-8")]
    for p in passages:
        row = (
            p["id"],
            p["schemeId"],
            p["schemeName"],
            all_names(p, catalog),
            p["state"],
            p["section"],
            p["lang"],
            p["text"],
            p["url"],
            p["fetchedAt"],
        )
        index = (p["id"], normalise(all_names(p, catalog)), normalise(p["text"]))
        lines.append(f"INSERT INTO passages VALUES ({', '.join(map(quote, row))});")
        lines.append(f"INSERT INTO passages_fts VALUES ({', '.join(map(quote, index))});")
    return "\n".join(lines) + "\n"


def public_only(passages: list[dict]) -> list[dict]:
    cleared = {s["url"] for s in json.loads(SOURCES.read_text(encoding="utf-8")) if s["publicReuse"]}
    return [p for p in passages if p["url"] in cleared]


if __name__ == "__main__":
    passages, target = load_passages(), DATA / "seed.sql"
    if "--public" in sys.argv:
        passages, target = public_only(passages), DATA / "seed-public.sql"
    target.write_text(seed_sql(passages), encoding="utf-8", newline="\n")
    print(f"{target.name}: {len(passages)} passages")
