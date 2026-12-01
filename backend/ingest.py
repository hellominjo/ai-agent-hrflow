from pathlib import Path
import re

from database import supabase
from rag.chunking import split_by_article
from rag.embedding import get_embedding

DATA_DIR = Path(__file__).parent / "data"

for file in DATA_DIR.glob("*.txt"):

    text = file.read_text(encoding="utf-8")

    document = supabase.table(
        "hr_documents"
    ).insert({
        "title": file.stem,
        "category": "HR",
        "version": "1.0"
    }).execute()

    document_id = document.data[0]["id"]

    chunks = split_by_article(text)

    for chunk in chunks:

        match = re.match(
            r"제\s*\d+\s*조(?:의\s*\d+)?",
            chunk
        )

        article = match.group() if match else None

        supabase.table("hr_chunks").insert({
            "document_id": document_id,
            "article": article,
            "content": chunk,
            "embedding": get_embedding(chunk),
            "metadata": {
                "source": file.name,
                "version": "1.0"
            }
        }).execute()

    print(f"Completed: {file.name}")