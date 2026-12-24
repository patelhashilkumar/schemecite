"""Only text we are allowed to show goes into the public database."""

from ingest.load import public_only, seed_sql
from ingest.parse import load_passages


def test_public_seed_has_only_sources_cleared_for_reuse():
    public = public_only(load_passages())
    assert {p["url"].split("/")[2] for p in public} == {"www.myscheme.gov.in"}
    assert len({p["schemeId"] for p in public}) == 97


def test_reloading_passages_does_not_reset_the_daily_count():
    assert "DROP TABLE IF EXISTS usage" not in seed_sql([])
    assert "CREATE TABLE IF NOT EXISTS usage" in seed_sql([])


def test_website_data_is_current_and_cleared_for_reuse():
    import json

    from ingest.load import WEBSITE_DATA, website_data

    saved = {file.stem: json.loads(file.read_text(encoding="utf-8")) for file in WEBSITE_DATA.glob("*.json")}
    assert saved == website_data(public_only(load_passages())), "run: uv run python -m ingest.load --public"
    assert all(scheme["url"].startswith("https://www.myscheme.gov.in/") for scheme in saved.values())
