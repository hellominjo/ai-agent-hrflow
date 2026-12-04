import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def load_json(filename: str):

    path = DATA_DIR / filename

    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


# ==================================================
# 1. 신청 가능한 Case 유형 조회
# ==================================================

def get_policy_case_types():

    records = load_json("hrcase.json")

    return [
        {
            "case_type": case_type,
            "title": record["title"],
            "description": record.get("description", ""),
            "label": f"{record['title']}하기",
        }
        for case_type, record in records.items()
    ]