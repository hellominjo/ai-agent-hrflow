# retriever.py: Vector DB 유사도 검색

from database import supabase
from rag.embedding import get_embedding

def retrieve(question: str, top_k: int = 5):

    embedding = get_embedding(question)

    result = supabase.rpc(
        "match_hr_chunks",
        {
            "query_embedding": embedding,
            "match_count": top_k
        }
    ).execute()

    return result.data