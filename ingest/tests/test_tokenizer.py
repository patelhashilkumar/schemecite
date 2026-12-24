"""Keyword search must keep whole Hindi and Gujarati words."""

import sqlite3
from pathlib import Path

from ingest.text import normalise

SCHEMA = (Path(__file__).parents[1] / "schema.sql").read_text(encoding="utf-8")


def terms(*texts: str) -> set[str]:
    db = sqlite3.connect(":memory:")
    db.executescript(SCHEMA)
    for text in texts:
        db.execute("INSERT INTO passages_fts (id, name, body) VALUES ('x', '', ?)", (normalise(text),))
    db.execute("CREATE VIRTUAL TABLE vocab USING fts5vocab(passages_fts, 'row')")
    return {row[0] for row in db.execute("SELECT term FROM vocab")}


def test_hindi_words_stay_whole():
    assert terms("विधवा पेंशन योजना") == {"विधवा", "पेंशन", "योजना"}


def test_gujarati_words_stay_whole():
    assert terms("વિધવા સહાય યોજના") == {"વિધવા", "સહાય", "યોજના"}


def test_invisible_joiner_does_not_split_a_word():
    # Real text from the Gujarat department page: a hidden U+200C sits inside the word.
    assert terms("છોડ્\u200cયાનું") == {"છોડ્યાનું"}


def test_local_digits_match_ascii_digits():
    assert terms("રૂ. ૧૨૫૦", "१८ वर्ष") >= {"1250", "18"}
