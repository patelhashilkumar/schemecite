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
WEBSITE_DATA = DATA.parent / "public" / "data"


def quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def seed_sql(passages: list[dict]) -> str:
    # One INSERT per row: D1 refuses any single statement over 100 KB.
    lines = [SCHEMA.read_text(encoding="utf-8")]
    for p in passages:
        row = (
            p["id"],
            p["schemeId"],
            p["schemeName"],
            p["state"],
            p["section"],
            p["lang"],
            p["text"],
            p["url"],
            p["fetchedAt"],
        )
        index = (p["id"], normalise(f"{p['schemeName']} {p['state']}"), normalise(p["text"]))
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
        for scheme_id, scheme in website_data(passages).items():
            page = json.dumps(scheme, ensure_ascii=False, indent=1) + "\n"
            (WEBSITE_DATA / f"{scheme_id}.json").write_text(page, encoding="utf-8", newline="\n")
    target.write_text(seed_sql(passages), encoding="utf-8", newline="\n")
    print(f"{target.name}: {len(passages)} passages")
