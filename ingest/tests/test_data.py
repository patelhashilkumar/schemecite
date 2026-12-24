"""Checks on the real passages, including facts read by eye from the official pages."""

import json
import re

import pytest

from ingest.parse import LIMIT, PASSAGES, load_passages


@pytest.fixture(scope="module")
def passages():
    return load_passages()


def test_ninety_seven_schemes(passages):
    states = {p["schemeId"]: p["state"] for p in passages}
    assert len(states) == 97
    assert list(states.values()).count("Central") == 60
    assert set(states.values()) == {"Central", "Gujarat", "Punjab"}


def test_every_row_has_link_language_and_section(passages):
    for p in passages:
        assert re.match(r"https://www\.myscheme\.gov\.in/schemes/", p["url"]), p["id"]
        assert p["lang"] == "en", p["id"]
        assert p["section"] in {"benefits", "eligibility", "documents", "apply", "other"}, p["id"]
        assert re.fullmatch(r"\d{4}-\d\d-\d\d", p["fetchedAt"]), p["id"]
        assert 0 < len(p["text"]) <= LIMIT, p["id"]


def test_ids_are_unique(passages):
    assert len({p["id"] for p in passages}) == len(passages)


def test_every_scheme_has_benefits_and_eligibility(passages):
    for scheme in {p["schemeId"] for p in passages}:
        sections = {p["section"] for p in passages if p["schemeId"] == scheme}
        assert {"benefits", "eligibility"} <= sections, scheme


@pytest.mark.parametrize(
    ("passage_id", "words"),
    [
        ("pm-kisan.en.benefits", "Rs. 6000 per annum per family"),
        ("ganga-swarupa-pension.en.eligibility", "₹1,20,000/-"),
    ],
)
def test_known_facts(passages, passage_id, words):
    assert words in {p["id"]: p["text"] for p in passages}[passage_id]


def test_saved_file_is_up_to_date(passages):
    saved = [json.loads(line) for line in PASSAGES.read_text(encoding="utf-8").splitlines()]
    assert saved == passages, "run: uv run python -m ingest.parse"
