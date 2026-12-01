"""
Evaluation Dashboard 비교용 시드 데이터 생성

최근 30일 동안 모델 x 실험 모드(base / rag / fine_tuning / rag_fine_tuning)
평가 이력을 hr_evaluations 테이블에 추가한다.

  python test_db.py           # 시드 데이터 추가 (이미 있으면 건너뜀)
  python test_db.py --reset   # 기존 시드 데이터 삭제 후 다시 추가
  python test_db.py --delete  # 시드 데이터만 삭제

시드 데이터는 evaluation_reason 이 "[SEED]" 로 시작한다.
"""

import sys
import json
import uuid
import random
import traceback
from pathlib import Path
from datetime import datetime, timedelta, timezone

from database import supabase
from evaluation.repository import TABLE_NAME

KST = timezone(timedelta(hours=9))
SEED_PREFIX = "[SEED]"
DAYS = 30
JUDGE_MODEL = "gpt-6.1-terra"
EVALUATION_VERSION = "v1.0"

# 모델별 기본 성능 (accuracy 기준 오프셋, latency 배수)
MODELS = {
    "gemini-3.6-flash": {"acc": 0, "lat": 1.0},
    "gpt-6.1-sol": {"acc": 3, "lat": 1.25},
    "claude-sonnet-5-5": {"acc": 4, "lat": 1.15},
    "deepseek-v4": {"acc": -3, "lat": 0.9},
}

# 실험 모드별 특성
MODES = {
    "base": {"acc": 60, "faith": None, "lat": 2.0, "in": 180, "out": 320, "rag": False},
    "rag": {"acc": 88, "faith": 90, "lat": 2.6, "in": 1050, "out": 290, "rag": True},
    "fine_tuning": {"acc": 74, "faith": None, "lat": 1.8, "in": 180, "out": 260, "rag": False},
    "rag_fine_tuning": {"acc": 93, "faith": 94, "lat": 2.4, "in": 1050, "out": 240, "rag": True},
}

FAILURE_RATE = 0.03

DATASET = Path(__file__).resolve().parent.parent / "fine-tuning" / "dataset" / "test.jsonl"


def load_questions():
    pairs = []
    for line in DATASET.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        messages = json.loads(line)["messages"]
        pairs.append((messages[1]["content"], messages[2]["content"]))
    return pairs


def clamp(value, low=0, high=100):
    return max(low, min(high, value))


def build_rows(rng: random.Random):
    questions = load_questions()
    today = datetime.now(KST).replace(hour=0, minute=0, second=0, microsecond=0)
    rows = []

    for day in range(DAYS - 1, -1, -1):
        date = today - timedelta(days=day)
        # 최근으로 올수록 성능이 조금씩 개선되는 추세
        trend = (DAYS - 1 - day) * 0.15

        for model_name, model in MODELS.items():
            question, reference = rng.choice(questions)
            run_id = str(uuid.uuid4())
            created = date + timedelta(
                hours=rng.randint(9, 17),
                minutes=rng.randint(0, 59),
                seconds=rng.randint(0, 59),
            )

            for i, (mode, cfg) in enumerate(MODES.items()):
                created_at = created + timedelta(seconds=i * 6)

                base_row = {
                    "run_id": run_id,
                    "question": question,
                    "reference_answer": reference,
                    "model_type": mode,
                    "model_name": model_name,
                    "judge_model": JUDGE_MODEL,
                    "evaluation_version": EVALUATION_VERSION,
                    "retrieval_latency": (
                        round(rng.uniform(0.25, 0.6), 3) if cfg["rag"] else None
                    ),
                    "sources": [],
                    "created_at": created_at.isoformat(),
                }

                if rng.random() < FAILURE_RATE:
                    rows.append({
                        **base_row,
                        "status": "failed",
                        "error_message": "APITimeoutError",
                        "evaluation_reason": f"{SEED_PREFIX} 모델 호출 실패",
                    })
                    continue

                accuracy = clamp(round(cfg["acc"] + model["acc"] + trend + rng.gauss(0, 6)))
                faithfulness = (
                    clamp(round(cfg["faith"] + model["acc"] / 2 + trend + rng.gauss(0, 4)))
                    if cfg["faith"] is not None
                    else None
                )
                input_tokens = int(cfg["in"] * rng.uniform(0.85, 1.2))
                output_tokens = int(cfg["out"] * rng.uniform(0.75, 1.3))

                rows.append({
                    **base_row,
                    "generated_answer": f"{SEED_PREFIX} {reference}",
                    "accuracy": accuracy,
                    "faithfulness": faithfulness,
                    "latency": round(cfg["lat"] * model["lat"] * rng.uniform(0.8, 1.25), 3),
                    "input_tokens": input_tokens,
                    "output_tokens": output_tokens,
                    "total_tokens": input_tokens + output_tokens,
                    "token_cost": None,
                    "evaluation_reason": f"{SEED_PREFIX} 비교용 가상 평가 데이터",
                    "status": "success",
                })

    return rows


def count_seed_rows():
    response = (
        supabase.table(TABLE_NAME)
        .select("id", count="exact")
        .like("evaluation_reason", f"{SEED_PREFIX}%")
        .limit(1)
        .execute()
    )
    return response.count or 0


def delete_seed_rows():
    supabase.table(TABLE_NAME).delete().like(
        "evaluation_reason", f"{SEED_PREFIX}%"
    ).execute()


def insert_rows(rows, batch_size=100):
    for start in range(0, len(rows), batch_size):
        supabase.table(TABLE_NAME).insert(rows[start:start + batch_size]).execute()


def main():
    args = set(sys.argv[1:])

    existing = count_seed_rows()

    if "--delete" in args or "--reset" in args:
        delete_seed_rows()
        print(f"Deleted seed rows: {existing}")
        existing = 0
        if "--delete" in args:
            return

    if existing:
        print(f"Seed data already exists ({existing} rows). Use --reset to recreate.")
        return

    rows = build_rows(random.Random(42))
    insert_rows(rows)

    failed = sum(1 for r in rows if r["status"] == "failed")
    print(
        f"DB INSERT SUCCESS: {len(rows)} rows "
        f"({DAYS} days x {len(MODELS)} models x {len(MODES)} modes, failed {failed})"
    )


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("DB INSERT FAILED")
        print("ERROR TYPE:", type(e).__name__)
        print("ERROR CODE:", getattr(e, "code", None))
        print("ERROR MESSAGE:", str(e))
        traceback.print_exc()
