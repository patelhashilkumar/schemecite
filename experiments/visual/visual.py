# /// script
# requires-python = ">=3.11"
# dependencies = ["colpali-engine==0.3.13", "pypdfium2==5.3.0", "pillow"]
# ///
"""Ranks the 40 page pictures for each question with a small ColPali-family model, on the CPU.

uv run experiments/visual/visual.py        writes data/visual/visual.json
"""

import json
import time
from pathlib import Path

import pypdfium2
import torch
from colpali_engine.models import ColIdefics3, ColIdefics3Processor

MODEL = "vidore/colSmol-256M"
ROOT = Path(__file__).parents[2]
questions = json.loads((Path(__file__).parent / "questions.json").read_text(encoding="utf-8"))
pdf = pypdfium2.PdfDocument(ROOT / "data/visual/shakti.pdf")
pages = [q["page"] for q in questions]
images = [pdf[page - 1].render(scale=1.5).to_pil().convert("RGB") for page in pages]

model = ColIdefics3.from_pretrained(MODEL, dtype=torch.float32, attn_implementation="eager").eval()
processor = ColIdefics3Processor.from_pretrained(MODEL)

start = time.time()
page_vectors = []
with torch.no_grad():
    for image in images:
        page_vectors.append(model(**processor.process_images([image]))[0])
        print(len(page_vectors), round(time.time() - start), "s", flush=True)
    per_page = (time.time() - start) / len(images)
    rankings, start = [], time.time()
    for q in questions:
        vector = model(**processor.process_queries([q["question"]]))[0]
        scores = [float((vector @ page.T).max(dim=1).values.sum()) for page in page_vectors]
        rankings.append([pages[i] for i in sorted(range(len(pages)), key=lambda i: -scores[i])])
size = sum(v.numel() * 2 for v in page_vectors)  # two bytes a number, as these indexes are usually stored
out = {
    "model": MODEL,
    "secondsPerPage": round(per_page, 2),
    "secondsPerQuestion": round((time.time() - start) / len(questions), 3),
    "bytesPerPage": size // len(pages),
    "rankings": rankings,
}
(ROOT / "data/visual/visual.json").write_text(json.dumps(out), encoding="utf-8")
print("finished")
