from pathlib import Path
import re
from collections import defaultdict

from database import supabase
from rag.chunking import split_by_article
from rag.embedding import get_embedding

DATA_DIR = Path(__file__).parent / "data"

for file in DATA_DIR.glob("*.txt"):

    text = file.read_text(encoding="utf-8")
    chunks = [
        chunk for chunk in split_by_article(text)
        if chunk.strip()
    ]

    if not chunks:
        print(f"Skipped (empty): {file.name}")
        continue

    # 1. 기존 문서 조회
    documents = supabase.table(
        "hr_documents"
    ).select("id, version").eq(
        "title", file.stem
    ).eq(
        "category", "HR"
    ).execute().data

    # 중복 문서가 있으면 임의로 수정하지 않음
    if len(documents) > 1:
        print(f"Skipped (duplicate): {file.name}")
        continue

    # 2. 기존 문서 확인 또는 신규 등록
    if documents:
        document_id = documents[0]["id"]
        version = documents[0]["version"]

        print(f"Checking: {file.name}")

    else:
        version = "1.0"

        document = supabase.table(
            "hr_documents"
        ).insert({
            "title": file.stem,
            "category": "HR",
            "version": version
        }).execute()

        document_id = document.data[0]["id"]

        print(f"New document: {file.name}")

    # 3. 기존 Chunk 조회
    existing_chunks = supabase.table(
        "hr_chunks"
    ).select(
        "id, article, content"
    ).eq(
        "document_id", document_id
    ).order("id").execute().data

    existing_map = defaultdict(list)

    for item in existing_chunks:
        existing_map[item["article"]].append(item)

    pending = []

    # 4. 조항별 변경 여부 확인
    for chunk in chunks:

        match = re.match(
            r"제\s*\d+\s*조(?:의\s*\d+)?",
            chunk
        )

        article = match.group() if match else None

        candidates = existing_map[article]

        # 동일한 내용의 Chunk 우선 확인
        existing = next(
            (item for item in candidates
             if item["content"] == chunk),
            None
        )

        if existing:
            candidates.remove(existing)
            print(f"Skipped: {file.stem} {article}")
            continue

        existing = candidates.pop(0) if candidates else None

        # 변경된 조항만 Embedding 생성
        payload = {
            "document_id": document_id,
            "article": article,
            "content": chunk,
            "embedding": get_embedding(chunk),
            "metadata": {
                "source": file.name,
                "version": version
            }
        }

        pending.append((existing, payload))

    # 5. 신규 등록 또는 업데이트
    for existing, payload in pending:

        if existing:
            supabase.table("hr_chunks").update(
                payload
            ).eq(
                "id", existing["id"]
            ).execute()

            print(f"Updated: {file.stem} {payload['article']}")

        else:
            supabase.table("hr_chunks").insert(
                payload
            ).execute()

            print(f"Inserted: {file.stem} {payload['article']}")

    # 6. 변경된 규정에서 사라진 조항만 삭제
    for remaining in existing_map.values():

        for item in remaining:
            supabase.table("hr_chunks").delete().eq(
                "id", item["id"]
            ).execute()

            print(f"Removed: {file.stem} {item['article']}")

    print(f"Completed: {file.name}")