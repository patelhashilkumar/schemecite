"""OCR text is only trusted when it agrees with the PDF it came from."""

import pytest

from ingest.ocr import problems


def test_lost_digit_is_reported():
    # Seen for real with Hindi-only OCR: the age limit 18 became 8.
    assert problems("18 से 70 वर्ष", "8 से 70 वर्ष") == [
        "number 18: 1 in PDF, 0 in OCR",
        "number 8: 0 in PDF, 1 in OCR",
    ]


def test_leftover_latin_word_is_reported():
    assert problems("दृष्टि", "एक आँख की The की हानि") == ["Latin word in Hindi text: The"]


def test_matching_text_has_no_problems():
    assert problems("रु. 20/- प्रति वर्ष", "रु. 20/- प्रति वर्ष") == []


@pytest.mark.parametrize("name", ["pmsby-hi", "pmjjby-hi"])
def test_saved_ocr_agrees_with_its_pdf(name):
    from ingest.ocr import OCR_DIR, RAW_DIR, pdf_text

    saved = (OCR_DIR / f"{name}.txt").read_text(encoding="utf-8")
    assert problems(pdf_text(RAW_DIR / f"{name}.pdf"), saved) == []
