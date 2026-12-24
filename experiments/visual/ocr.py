"""Reads the 40 pages as if they were scans: a picture at 150 dpi, then Tesseract. Needs Tesseract and Poppler."""

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).parents[2]
questions = json.loads((Path(__file__).parent / "questions.json").read_text(encoding="utf-8"))
texts = {}
for page in [str(q["page"]) for q in questions]:
    picture = subprocess.run(
        ["pdftoppm", "-r", "150", "-f", page, "-l", page, "-png", ROOT / "data/visual/shakti.pdf"],
        check=True,
        capture_output=True,
    ).stdout
    read = subprocess.run(
        ["tesseract", "-", "-", "-l", "eng", "--psm", "4"], input=picture, check=True, capture_output=True
    )
    texts[page] = " ".join(read.stdout.decode().split())
(ROOT / "data/visual/ocr.json").write_text(json.dumps(texts), encoding="utf-8")
