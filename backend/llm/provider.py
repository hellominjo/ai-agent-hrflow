
import os
import logging

from dotenv import load_dotenv
from openai import OpenAI, APIStatusError, APIConnectionError

load_dotenv()

logger = logging.getLogger(__name__)

client = OpenAI(
    api_key=os.environ["OPENAI_API_KEY"],
    base_url=os.environ["OPENAI_BASE_URL"],
    timeout=120.0,
    max_retries=0
)


def generate_answer(
    question: str,
    context: str = "",
    fine_tuned: bool = False
) -> dict:

    # 1. 모델 선택
    model = (
        os.getenv("FINE_TUNED_MODEL")
        if fine_tuned
        else os.getenv("BASE_MODEL")
    )

    if not model:
        raise ValueError(
            "BASE_MODEL 또는 FINE_TUNED_MODEL이 설정되지 않았습니다."
        )

    # 2. 시스템 프롬프트
    system_prompt = """
당신은 HR 업무 전문 AI Assistant입니다.

다음 원칙을 준수하세요.

1. 인사, 급여, 근태, 복리후생 관련 질문에 답변합니다.
2. 참고 규정이 제공되면 해당 규정을 우선 적용합니다.
3. 확인되지 않은 회사 내부 규정을 임의로 생성하지 않습니다.
4. 근거가 부족하면 확인이 필요하다고 안내합니다.
5. 개인정보 및 민감정보를 보호합니다.
6. 명확하고 간결한 한국어로 답변합니다.
"""

    # 3. 사용자 프롬프트
    user_prompt = f"""
[참고 규정]
{context if context else "제공된 참고 규정 없음"}

[질문]
{question}
"""

    # 4. API 호출
    try:
        logger.info(
            "[Provider] Model=%s, RAG=%s, Fine-tuning=%s",
            model,
            bool(context),
            fine_tuned
        )

        response = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": user_prompt
                }
            ]
        )

        # 5. 응답 확인
        if not response.choices:
            raise ValueError("모델 응답 choices가 비어 있습니다.")

        answer = response.choices[0].message.content

        if not answer or not answer.strip():
            raise ValueError("모델 답변이 비어 있습니다.")

        # 6. 토큰 사용량
        usage = response.usage

        result = {
            "answer": answer.strip(),
            "model": model,
            "input_tokens": (
                usage.prompt_tokens if usage else None
            ),
            "output_tokens": (
                usage.completion_tokens if usage else None
            ),
            "total_tokens": (
                usage.total_tokens if usage else None
            )
        }

        logger.info("[Provider] SUCCESS: %s", model)

        return result

    except APIStatusError as e:
        logger.error(
            "[Provider] API Error: model=%s, status=%s, body=%s",
            model,
            e.status_code,
            e.body
        )
        raise

    except APIConnectionError as e:
        logger.error(
            "[Provider] Connection Error: %s",
            str(e)
        )
        raise

    except Exception:
        logger.exception("[Provider] Unexpected Error")
        raise
