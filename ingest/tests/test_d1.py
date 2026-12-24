"""Load the passages into a real local D1 and search them. Needs `npm install` first."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from ingest.load import seed_sql
from ingest.parse import load_passages
from ingest.text import normalise

ROOT = Path(__file__).parents[2]


@pytest.fixture(scope="module")
def d1(tmp_path_factory):
    folder = tmp_path_factory.mktemp("d1")

    def run(sql: str) -> list[dict]:
        # A file, not --command: Windows can garble Gujarati passed on the command line.
        file = folder / "query.sql"
        file.write_text(sql, encoding="utf-8")
        command = [shutil.which("npx"), "wrangler", "d1", "execute", "schemecite", "--local", "--json"]
        command += ["--persist-to", str(folder / "state"), "--file", str(file)]
        done = subprocess.run(command, check=False, cwd=ROOT, capture_output=True, encoding="utf-8")
        assert done.returncode == 0, done.stdout + done.stderr
        return json.loads(done.stdout)[-1]["results"]

    run(seed_sql(load_passages()))
    return run


def top_scheme(d1, word: str) -> str:
    rows = d1(
        "SELECT p.scheme_id FROM passages_fts f JOIN passages p ON p.id = f.id "
        f"WHERE passages_fts MATCH '\"{normalise(word)}\"' ORDER BY bm25(passages_fts) LIMIT 1;"
    )
    return rows[0]["scheme_id"] if rows else "nothing found"


def test_every_passage_is_loaded_and_indexed(d1):
    counts = d1(
        "SELECT (SELECT count(*) FROM passages) AS rows, (SELECT count(*) FROM passages_fts) AS indexed;"
    )
    assert counts == [{"rows": len(load_passages()), "indexed": len(load_passages())}]


@pytest.mark.parametrize(
    ("word", "scheme"),
    [
        ("વિધવા", "ganga-swarupa-pension"),  # widow
        ("દીકરી", "vahli-dikri"),  # daughter
        ("છોડ્યાનું", "ganga-swarupa-pension"),  # typed without the hidden character in the source
        ("दुर्घटना", "pmsby"),  # accident
        ("MYSY", "mysy"),
    ],
)
def test_word_finds_the_right_scheme(d1, word, scheme):
    assert top_scheme(d1, word) == scheme


def test_text_comes_back_unchanged(d1):
    saved = next(p for p in load_passages() if p["id"] == "ganga-swarupa-pension.gu.documents")
    rows = d1("SELECT text, url FROM passages WHERE id = 'ganga-swarupa-pension.gu.documents';")
    assert rows == [{"text": saved["text"], "url": saved["url"]}]
