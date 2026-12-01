# chunking.py: 인사규정 조항별 텍스트 분리

import re

def split_by_article(text: str):
    chunks = re.split(
        r"(?=제\s*\d+\s*조(?:의\s*\d+)?)",
        text
    )

    return [
        chunk.strip()
        for chunk in chunks
        if chunk.strip()
    ]