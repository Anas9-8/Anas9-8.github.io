"""Copies the word lists for the browser and lets the real Python code answer the shared test cases.

python tests/make_biosamples.py ../biosamples-mcp            word lists and test cases
python tests/make_biosamples.py ../biosamples-mcp archive    also asks the public archive and records the answers
"""
import json
import sys
from datetime import date
from pathlib import Path

repo, site = Path(sys.argv[1]).resolve(), Path(__file__).resolve().parents[1]
sys.path.insert(0, str(repo))
from src.parser import WORDS  # noqa: E402
from src.record import CHECKLISTS, describe  # noqa: E402

CASES = [
    ["Blood from a 45-year-old woman with diabetes, taken in Heidelberg in June 2023", {}, "human"],
    ["Blut von einer 45 Jahre alten Frau mit Diabetes, entnommen in Heidelberg im Juni 2023", {}, "human"],
    ["Mouse liver from Berlin", {}, "basic"],
    ["Mauseleber aus München, 14.03.2024", {}, "basic"],
    ["Leber einer Maus aus München, 14.03.2024", {}, "basic"],
    ["Human or mouse blood from Berlin 2023", {}, "basic"],
    ["Human or mouse blood from Berlin 2023", {"organism": "Maus"}, "basic"],
    ["Human blood sample", {"collection_date": "2023-06-15", "country": "Heidelberg"}, "basic"],
    ["Human blood 31.02.2023 from Paris", {}, "basic"],
    ["Human blood, no diabetes, Spain 2022", {}, "basic"],
    ["Menschliches Blut ohne bekannte Leukämie, Berlin 2021", {}, "human"],
    ["Human with lung cancer, UK, March 2020", {}, "basic"],
    ["Human blood from Berlin 2023", {"collection_date": "2999"}, "basic"],
    ["Human blood from Berlin 2023", {"collection_date": "2023-02-31"}, "basic"],
    ["Human blood from Berlin 2023", {"age": "200", "sex": "x"}, "human"],
    ["Human blood from Berlin 2023", {"organism": "unicorn"}, "basic"],
    ["Human blood 2023", {"country": "not collected"}, "basic"],
    ["Mouse liver from Berlin", {"collection_date": "2023-06"}, "basic"],
    ["Mouse liver from Berlin", {"collection_date": "2023-13"}, "basic"],
    ["Mouse liver from Berlin", {"collection_date": "06.2023"}, "basic"],
    ["Mouse liver from Berlin, 5/6/2023", {}, "basic"],
    ["Mouse liver from Berlin, 2024-02-29", {}, "basic"],
    ["Mouse liver from Berlin, 1.3.2024 in JUNE 2023", {}, "basic"],
    ["Urin eines Mannes und einer Frau, Mannheim 2025-01-07", {}, "human"],
    ["Letter that was delivered to us", {}, "basic"],
    ["", {}, "basic"],
]

QUESTIONS = ["Human blood samples collected in Europe after 2020 related to diabetes", "Mouse liver samples after 2015", "Human lung cancer tissue from Germany"]


def main():
    rows = []
    for sentence, answers, checklist in CASES:
        r = describe(sentence, answers, checklist)
        rows.append({"given": [sentence, answers, checklist], "status": r["status"], "details": r["details"], "questions": [[q["field"], q["reason"]] for q in r["questions"]], "record": r.get("record")})
    write = lambda path, data: path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    write(site / "tests/biosamples_cases.json", rows)
    write(site / "biosamples/data.json", {"words": WORDS, "checklists": CHECKLISTS})
    print(len(rows), "cases")
    if sys.argv[2:] == ["archive"]:
        from src import archive

        answers = [{"question": q, **archive.search(q, limit=3)} for q in QUESTIONS]
        write(site / "biosamples/archive.json", {"date": date.today().isoformat(), "answers": [{k: a[k] for k in ("question", "looked_at", "counts", "place_or_time_not_stated")} for a in answers]})
        print([(a["looked_at"], a["counts"]) for a in answers])


main()
