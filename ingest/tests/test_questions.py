"""The test questions must be fair: each answer really is in the public data."""

import json
import re
from collections import Counter

from ingest.load import public_only
from ingest.parse import DATA, load_passages

QUESTIONS = [json.loads(line) for line in (DATA.parent / "eval/questions.jsonl").read_text(encoding="utf-8").splitlines()]


def test_fifty_questions_per_language_with_ten_that_have_no_answer():
    main = [q for q in QUESTIONS if q["lang"] != "hi-latn"]
    assert Counter(q["lang"] for q in main) == {"en": 50, "hi": 50, "gu": 50}
    assert Counter(q["lang"] for q in main if not q["schemeId"]) == {"en": 10, "hi": 10, "gu": 10}


def test_every_expected_answer_is_in_the_public_data():
    passages = public_only(load_passages())
    for q in QUESTIONS:
        if q["schemeId"]:
            found = [p for p in passages if p["schemeId"] == q["schemeId"] and re.search(q["fact"], p["text"])]
            assert found, q["id"]
