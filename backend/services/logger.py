import logging
import re
import time

from datetime import datetime, timezone

from database import supabase


logger = logging.getLogger(__name__)

TABLE_NAME = "hr_prompt_logs"


# ==================================================
# 개인정보 마스킹
# ==================================================

def mask_sensitive_data(text: str | None):

    if not text:
        return text

    # 주민등록번호
    text = re.sub(
        r"\b\d{6}[- ]?[1-8]\d{6}\b",
        "[주민등록번호]",
        text,
    )

    # 휴대전화 번호
    text = re.sub(
        r"\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b",
        "[전화번호]",
        text,
    )

    # 이메일
    text = re.sub(
        r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",
        "[이메일]",
        text,
    )

    return text


# ==================================================
# STEP 1. 사용자 질문 로그 생성
# ==================================================

def start_prompt_log(
    employee_id: str | None,
    agent_type: str,
    prompt: str,
    session_id: str | None = None,
    model_name: str | None = None,
):

    started_at = time.perf_counter()

    log = {
        "id": None,
        "started_at": started_at,
    }

    try:

        data = {
            "employee_id": employee_id,
            "session_id": session_id,
            "agent_type": agent_type,
            "prompt": mask_sensitive_data(prompt),
            "model_name": model_name,
            "status": "pending",
            "created_at": datetime.now(
                timezone.utc
            ).isoformat(),
        }

        result = (
            supabase
            .table(TABLE_NAME)
            .insert(data)
            .execute()
        )

        if result.data:
            log["id"] = result.data[0]["id"]

        return log

    except Exception as e:

        logger.error(
            "Prompt log 생성 실패: %s",
            type(e).__name__,
        )

        return log


# ==================================================
# STEP 2. AI 답변 성공 로그 업데이트
# ==================================================

def complete_prompt_log(
    log: dict,
    response: str,
    model_name: str | None = None,
):

    if not log.get("id"):
        return False

    latency_ms = int(
        (time.perf_counter() - log["started_at"]) * 1000
    )

    try:

        data = {
            "response": mask_sensitive_data(response),
            "latency_ms": latency_ms,
            "status": "success",
            "error_message": None,
            "completed_at": datetime.now(
                timezone.utc
            ).isoformat(),
        }

        if model_name is not None:
            data["model_name"] = model_name

        (
            supabase
            .table(TABLE_NAME)
            .update(data)
            .eq("id", log["id"])
            .execute()
        )

        return True

    except Exception as e:

        logger.error(
            "Prompt log 업데이트 실패: %s",
            type(e).__name__,
        )

        return False


# ==================================================
# STEP 3. AI 답변 실패 로그 업데이트
# ==================================================

def fail_prompt_log(
    log: dict,
    error: Exception,
):

    if not log.get("id"):
        return False

    latency_ms = int(
        (time.perf_counter() - log["started_at"]) * 1000
    )

    try:

        data = {
            "status": "failed",
            "error_message": type(error).__name__,
            "latency_ms": latency_ms,
            "completed_at": datetime.now(
                timezone.utc
            ).isoformat(),
        }

        (
            supabase
            .table(TABLE_NAME)
            .update(data)
            .eq("id", log["id"])
            .execute()
        )

        return True

    except Exception as e:

        logger.error(
            "Prompt 오류 로그 저장 실패: %s",
            type(e).__name__,
        )

        return False