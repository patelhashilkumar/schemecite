"""Only text we are allowed to show goes into the public database."""

from ingest.load import public_only
from ingest.parse import load_passages


def test_public_seed_has_only_sources_cleared_for_reuse():
    public = public_only(load_passages())
    assert {p["url"].split("/")[2] for p in public} == {"www.myscheme.gov.in"}
    assert len({p["schemeId"] for p in public}) == 97
