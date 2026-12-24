"""Write data/seed.sql, which rebuilds the D1 search tables from the parsed passages.

Usage: npm run load:local     (writes the file and loads it into the local D1)
"""

from pathlib import Path

from ingest.parse import DATA, load_passages
from ingest.text import normalise

SCHEMA = Path(__file__).parent / "schema.sql"
SEED = DATA / "seed.sql"


def quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def seed_sql(passages: list[dict]) -> str:
    # One INSERT per row: D1 refuses any single statement over 100 KB.
    lines = [SCHEMA.read_text(encoding="utf-8")]
    for p in passages:
        row = (p["id"], p["schemeId"], p["schemeName"], p["section"], p["lang"], p["text"], p["url"], p["fetchedAt"])
        index = (p["id"], normalise(p["schemeName"]), normalise(p["text"]))
        lines.append(f"INSERT INTO passages VALUES ({', '.join(map(quote, row))});")
        lines.append(f"INSERT INTO passages_fts VALUES ({', '.join(map(quote, index))});")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    passages = load_passages()
    SEED.write_text(seed_sql(passages), encoding="utf-8", newline="\n")
    print(f"{SEED.name}: {len(passages)} passages")
