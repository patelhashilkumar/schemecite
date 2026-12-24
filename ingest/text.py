"""One text clean-up step, used for both indexed text and search queries."""

import unicodedata

# Zero-width space, non-joiner, joiner and byte-order mark: invisible, but they split words in FTS5.
INVISIBLE = dict.fromkeys([0x200B, 0x200C, 0x200D, 0xFEFF])
# Devanagari and Gujarati digits become 0-9, so "૧૨૫૦" and "1250" match.
DIGITS = {start + n: str(n) for start in (0x0966, 0x0AE6) for n in range(10)}


def normalise(text: str) -> str:
    return unicodedata.normalize("NFC", text).translate(INVISIBLE | DIGITS)
