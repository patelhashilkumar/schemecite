"""Read the Hindi rules PDFs as images, because their built-in text layer is garbled.

Usage: uv run python -m ingest.ocr            (needs Poppler, and Tesseract 5 with the
                                                eng and hin "tessdata_best" models)

The garbled layer still has every number right, so it is used to check the OCR. Nothing is saved
if a number differs or an English word appears where Hindi should be.
"""

import re
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path

import pypdfium2

DATA = Path(__file__).parents[1] / "data"
RAW_DIR = DATA / "raw"
OCR_DIR = DATA / "ocr"

# "hin" alone drops the digit 1 ("18" becomes "8"). English first, then Hindi, reads digits correctly.
LANGUAGES = "eng+hin"

# Misread words, each corrected by looking at the page image.
CORRECTIONS = {
    "pmsby-hi": [("एक आँख की The की हानि", "एक आँख की दृष्टि की हानि")],
    "pmjjby-hi": [("नवीकरणयोग्य gl", "नवीकरणयोग्य है।")],
}


def problems(pdf_layer: str, ocr: str) -> list[str]:
    def numbers(text: str) -> Counter:
        return Counter(re.findall(r"[0-9]+", text))

    want, got = numbers(pdf_layer), numbers(ocr)
    found = [
        f"number {n}: {want[n]} in PDF, {got[n]} in OCR"
        for n in sorted(want | got, key=int, reverse=True)
        if want[n] != got[n]
    ]
    return found + [f"Latin word in Hindi text: {word}" for word in re.findall(r"[A-Za-z]{2,}", ocr)]


def pdf_text(path: Path) -> str:
    with pypdfium2.PdfDocument(path) as pdf:
        return "\n".join(page.get_textpage().get_text_range() for page in pdf)


def read_pages(path: Path) -> str:
    pages = []
    with tempfile.TemporaryDirectory() as folder:
        # Poppler, not PDFium: with PDFium's rendering of these files Tesseract misread several numbers.
        subprocess.run(["pdftoppm", "-r", "300", "-gray", "-png", str(path), f"{folder}/page"], check=True)
        for image in sorted(Path(folder).glob("*.png")):
            command = ["tesseract", str(image), "-", "-l", LANGUAGES, "--psm", "4"]
            pages.append(subprocess.run(command, capture_output=True, check=True, encoding="utf-8").stdout)
    return "\n".join(pages).replace("\f", "")


def main() -> int:
    failed = False
    for name, corrections in CORRECTIONS.items():
        pdf = RAW_DIR / f"{name}.pdf"
        text = read_pages(pdf)
        for wrong, right in corrections:
            text = text.replace(wrong, right)
        if found := problems(pdf_text(pdf), text):
            failed = True
            print(f"{name}: NOT saved", *found, sep="\n  ")
            continue
        (OCR_DIR / f"{name}.txt").write_text(text, encoding="utf-8", newline="\n")
        print(f"{name}: saved, all numbers match the PDF")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
