# embedding.py: 텍스트 벡터 변환

import os

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(
    api_key=os.environ["OPENAI_API_KEY"],
    base_url=os.environ["OPENAI_BASE_URL"]    
)

def get_embedding(text: str):
    response = client.embeddings.create(
        model=os.environ["OPENAI_EMBEDDING_MODEL"],
        input=text
    )
    
    return response.data[0].embedding

# print(len(result.data[0].embedding)) : embedding 모델 확인(1536)