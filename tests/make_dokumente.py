"""Collects what the browser needs: the invented instructions as passages, the recorded answers and test cases for the check.

python tests/make_dokumente.py ../sovereign-document-agent [answers.json]
"""
import json
import sys
from datetime import date
from pathlib import Path

repo, site = Path(sys.argv[1]).resolve(), Path(__file__).resolve().parents[1]
sys.path.insert(0, str(repo))
from scripts.create_mock_docs import SOPS  # noqa: E402
from src.checker import best_passage, unsupported_numbers  # noqa: E402

CASES = ["30 Minuten warten.", "dreißig Minuten warten.", "45 Minuten warten.", "Höchstens 0,1 g Unterschied.", "Höchstens 0.1 g Unterschied.", "Höchstens 0,5 g.", "Der Laborleitung melden.", "", "In 30 Minuten 3 mal prüfen, 12 Monate lang."]


def main():
    documents = [
        {"doc_id": d, "version": v, "valid_from": "-".join(reversed(day.split("."))), "title": title,
         "passages": [{"page": n, "section": s, "text": "\n".join(lines)} for n, page in enumerate(pages, 1) for s, lines in page]}
        for d, v, day, title, pages in SOPS
    ]
    write = lambda path, data: path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    write(site / "dokumente/documents.json", documents)
    passages = [{"text": f"{p['section']}\n{p['text']}"} for p in documents[1]["passages"]]
    write(site / "tests/dokumente_cases.json", {"passages": passages, "cases": [{"answer": a, "unsupported": unsupported_numbers(a, passages), "best": best_passage(a, passages)} for a in CASES]})
    print(len(documents), "documents")
    if len(sys.argv) > 2:
        rows = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
        write(site / "dokumente/answers.json", {"recorded": date.today().isoformat(), "model": "qwen2.5:3b", "rows": rows})
        print(len(rows), "answers,", sum(r["right"] for r in rows), "right,", sum(r["place_right"] for r in rows), "places right")


main()
