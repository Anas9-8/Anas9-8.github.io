"""Records real answers of biosamples-mcp for the web demo. Only reads from the public database."""
import asyncio
import json
import sys
from datetime import date

from src.checklist_validator import validate_sample
from src.nlp_parser import COUNTRY_MAP, DISEASE_KEYWORDS, ORGANISM_MAP, TISSUE_KEYWORDS, parse_sample_description
from src.tools.natural_search_tool import run_natural_search_tool

QUERIES = ["human blood COVID-19 Germany", "mouse liver 2021", "human lung cancer", "rat brain"]
CASES = QUERIES + [
    "Human liver biopsy from London 2023 with cirrhosis", "please send us human blood", "human blood, US", "Mice, bone marrow, leukemia",
    "45-year-old female patient, blood, diabetes, Berlin 2024", "sample delivered yesterday", "", "RAT kidney 1999 Paris", "woman with Alzheimer's, brain, 2019, uk",
]


async def main(out: str) -> None:
    searches = {}
    for query in QUERIES:
        result = await run_natural_search_tool({"query": query})
        # Leave out the test records that this project itself once sent to the archive
        rows = [r for r in result["results"] if not r["accession"].startswith("SAMEA1220052")]
        searches[query] = {"widened": result["search_widened"], "not_filtered": result["not_filtered"], "rows": [
            {k: r[k] for k in ("accession", "name", "organism", "tissue", "disease")} for r in rows[:6]]}
        print(query, len(rows))
    cases = [{"text": c, "extracted": (e := parse_sample_description(c)["extracted"]), "missing": validate_sample(e, "human_sample")["missing_required"]} for c in CASES]
    data = {"recorded": date.today().isoformat(), "words": {"organisms": {k: list(v) for k, v in ORGANISM_MAP.items()}, "tissues": TISSUE_KEYWORDS,
            "diseases": DISEASE_KEYWORDS, "countries": COUNTRY_MAP}, "searches": searches, "cases": cases}
    json.dump(data, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


asyncio.run(main(sys.argv[1]))
