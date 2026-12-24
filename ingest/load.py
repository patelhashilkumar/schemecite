"""Write the database of the search experiment: 97 schemes, cut into passages.

Usage: npm run eval:load
"""

import json
from pathlib import Path

from ingest.parse import DATA, load_passages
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


if __name__ == "__main__":
    passages, target = load_passages(), DATA / "seed-experiment.sql"
    target.write_text(seed_sql(passages), encoding="utf-8", newline="\n")
    print(f"{target.name}: {len(passages)} passages")
