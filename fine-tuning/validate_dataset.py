# 학습 데이터 검증 코드
import json
from pathlib import Path

DATA_DIR = Path(__file__).parent / "dataset"

expected_counts = {
    "train.jsonl": 100,
    "validation.jsonl": 20,
    "test.jsonl": 30
}

seen_questions = set()

for filename, expected in expected_counts.items():

    path = DATA_DIR / filename
    count = 0

    with open(path, encoding="utf-8") as f:
        for line_no, line in enumerate(f, 1):

            try:
                data = json.loads(line)
                messages = data["messages"]

                assert [m["role"] for m in messages] == [
                    "system", "user", "assistant"
                ]

                assert all(
                    m["content"].strip()
                    for m in messages
                )

                question = messages[1]["content"].strip()

                if question in seen_questions:
                    print(f"중복 질문: {filename}:{line_no}")

                seen_questions.add(question)
                count += 1

            except Exception as e:
                print(f"오류: {filename}:{line_no} - {e}")

    print(f"{filename}: {count}/{expected}건")