"""Checks on the real passages, including facts read by eye from the official pages."""

import json
import re

import pytest

from ingest.parse import LIMIT, PASSAGES, load_passages

SCRIPTS = {"en": r"[A-Za-z]", "hi": r"[\u0900-\u097F]", "gu": r"[\u0A80-\u0AFF]"}


@pytest.fixture(scope="module")
def passages():
    return load_passages()


def test_hundred_schemes_in_three_languages(passages):
    states = {p["schemeId"]: p["state"] for p in passages}
    assert len(states) == 100
    assert list(states.values()).count("Central") == 60
    assert set(states.values()) == {"Central", "Gujarat", "Punjab"}
    assert {p["lang"] for p in passages} == {"en", "hi", "gu"}


def test_every_row_has_link_language_and_section(passages):
    for p in passages:
        assert re.match(r"https://[a-z.]+\.gov\.in/", p["url"]), p["id"]
        assert p["lang"] in SCRIPTS, p["id"]
        assert p["section"] in {"benefits", "eligibility", "documents", "apply", "other"}, p["id"]
        assert re.fullmatch(r"\d{4}-\d\d-\d\d", p["fetchedAt"]), p["id"]
        assert 0 < len(p["text"]) <= LIMIT, p["id"]


def test_ids_are_unique(passages):
    assert len({p["id"] for p in passages}) == len(passages)


def test_text_is_really_in_the_stated_language(passages):
    # myScheme's Hindi and Gujarati pages translate the headings but leave the scheme text in English.
    for p in passages:
        letters = {lang: len(re.findall(script, p["text"])) for lang, script in SCRIPTS.items()}
        assert max(letters, key=letters.get) == p["lang"], p["id"]


def test_every_scheme_has_benefits_and_eligibility(passages):
    for scheme in {p["schemeId"] for p in passages}:
        sections = {p["section"] for p in passages if p["schemeId"] == scheme}
        assert {"benefits", "eligibility"} <= sections, scheme


@pytest.mark.parametrize(
    ("passage_id", "words"),
    [
        ("pm-kisan.en.benefits", "Rs. 6000 per annum per family"),
        ("ganga-swarupa-pension.en.eligibility", "₹1,20,000/-"),
        ("ganga-swarupa-pension.gu.eligibility", "રૂ.૧,૨૦,૦૦૦"),
        ("ganga-swarupa-pension.gu.benefits", "૧૨૫૦"),
        ("vahli-dikri.gu.benefits", "રૂ.૪૦૦૦"),
        ("pmsby.hi.eligibility", "18 वर्ष (पूर्ण) और 70 वर्ष"),
        ("pmsby.hi.premium", "रु. 20/-"),
        ("pmjjby.hi.eligibility", "50 वर्ष"),
        ("pmjjby.hi.premium", "रु. 436/-"),
        ("pmjjby.hi.enrolment", "रु. 342/-"),
    ],
)
def test_known_facts(passages, passage_id, words):
    assert words in {p["id"]: p["text"] for p in passages}[passage_id]


def test_saved_file_is_up_to_date(passages):
    saved = [json.loads(line) for line in PASSAGES.read_text(encoding="utf-8").splitlines()]
    assert saved == passages, "run: uv run python -m ingest.parse"
