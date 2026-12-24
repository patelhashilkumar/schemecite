"""Write data/seed.sql, which rebuilds the D1 search tables from the parsed passages.

Usage: npm run load:local      every passage, into the local D1
       npm run load:remote     only sources marked publicReuse in sources.json, into the live D1.
                               Also writes public/data/, one file per scheme, which the step pages read
"""

import json
import sys
from pathlib import Path

from ingest.parse import DATA, SOURCES, load_passages
from ingest.text import normalise

SCHEMA = Path(__file__).parent / "schema.sql"
CATALOG = Path(__file__).parent / "catalog.json"
STATES = {"Central": "", "Gujarat": "Gujarat गुजरात ગુજરાત", "Punjab": "Punjab पंजाब પંજાબ"}
WEBSITE_DATA = DATA.parent / "public" / "data"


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


def website_data(passages: list[dict]) -> dict:
    schemes: dict[str, dict] = {}
    for p in passages:
        scheme = schemes.setdefault(
            p["schemeId"],
            {
                "name": p["schemeName"],
                "state": p["state"],
                "url": p["url"],
                "fetchedAt": p["fetchedAt"],
                "passages": [],
            },
        )
        scheme["passages"].append({"id": p["id"], "section": p["section"], "text": p["text"]})
    return schemes


if __name__ == "__main__":
    passages, target = load_passages(), DATA / "seed.sql"
    if "--public" in sys.argv:
        passages, target = public_only(passages), DATA / "seed-public.sql"
        catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
        states = {p["schemeId"]: p["state"] for p in passages}
        cards = {scheme_id: {**card, "state": states[scheme_id]} for scheme_id, card in catalog.items()}
        script = f"// Written by ingest/load.py from ingest/catalog.json.\nexport const SCHEMES = {json.dumps(cards, ensure_ascii=False, indent=1)};\n"
        (WEBSITE_DATA.parent / "catalog.js").write_text(script, encoding="utf-8", newline="\n")
        for scheme_id, scheme in website_data(passages).items():
            page = json.dumps(scheme, ensure_ascii=False, indent=1) + "\n"
            (WEBSITE_DATA / f"{scheme_id}.json").write_text(page, encoding="utf-8", newline="\n")
    target.write_text(seed_sql(passages), encoding="utf-8", newline="\n")
    print(f"{target.name}: {len(passages)} passages")
