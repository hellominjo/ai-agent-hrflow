import os
import traceback

from dotenv import load_dotenv

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from fastapi import HTTPException
from pydantic import BaseModel, Field

from services.payroll import (
    get_employees,
    get_employee,
    get_payroll,
    get_payroll_months
)

from agents.payroll import explain_payroll

from services.logger import (
    start_prompt_log,
    complete_prompt_log,
    fail_prompt_log,
)

from typing import Literal
from pydantic import BaseModel, Field
from evaluation.comparator import compare_models


ModelMode = Literal[
    "base",
    "rag",
    "fine_tuning",
    "rag_fine_tuning"
]

load_dotenv()

app = FastAPI(
    title="HR Flow API",
    version="0.1.0",
    openapi_url="/openapi.json",
    )

origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

@app.get("/")
def root():
    return {
        "service": "HR Flow",
        "status": "running"
    }

@app.get("/health")
def health():
    return {"status": "ok"}


from pydantic import BaseModel
from rag.engine import ask_hr


class ChatRequest(BaseModel):
    question: str
    employee_id: str | None = None
    session_id: str | None = None


@app.post("/api/policy/chat")
def chat(request: ChatRequest):

    # STEP 1. Prompt Log 생성
    log = start_prompt_log(
        employee_id=request.employee_id,
        session_id=request.session_id,
        agent_type="policy",
        prompt=request.question,
    )

    try:

        # STEP 2. Policy Agent 실행
        result = ask_hr(request.question)

        # STEP 3. 성공 로그 업데이트
        complete_prompt_log(
            log=log,
            response=result.get("answer", ""),
            model_name=(
                result.get("model")
                or result.get("model_name")
                or os.getenv("OPENAI_MODEL")
            ),
        )

        return result

    except HTTPException as e:

        fail_prompt_log(log, e)
        raise

    except Exception as e:

        # STEP 4. 실패 로그 업데이트
        fail_prompt_log(log, e)

        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="인사 규정 답변 생성 중 오류가 발생했습니다.",
        )

class CompareRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    reference: str = ""
    modes: list[ModelMode] = [
        "base",
        "rag",
        "fine_tuning",
        "rag_fine_tuning"
    ]


@app.post("/api/compare")
def compare(request: CompareRequest):

    return compare_models(
        question=request.question,
        reference=request.reference,
        modes=request.modes
    )


from datetime import date
from typing import Optional

from fastapi import Query

from evaluation.repository import (
    get_evaluations,
    get_evaluation_summary
)


@app.get("/api/evaluations")
def evaluation_history(
    model_name: Optional[str] = None,
    model_type: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0)
):
    return {
        "data": get_evaluations(
            model_name=model_name,
            model_type=model_type,
            start_date=str(start_date) if start_date else None,
            end_date=str(end_date) if end_date else None,
            limit=limit,
            offset=offset
        )
    }


@app.get("/api/evaluations/summary")
def evaluation_summary(
    model_name: Optional[str] = None,
    model_type: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
):
    return get_evaluation_summary(
        model_name=model_name,
        model_type=model_type,
        start_date=str(start_date) if start_date else None,
        end_date=str(end_date) if end_date else None
    )

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "HR Flow Agent",
        "version": "0.1.0"
    }


class PayrollRequest(BaseModel):

    employee_id: str = Field(
        min_length=1,
        max_length=30
    )

    previous_month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )

    current_month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )


@app.get("/api/employees")
def employees():

    return get_employees()


@app.get("/api/employees/{employee_id}")
def employee_detail(employee_id: str):

    try:
        return get_employee(employee_id)

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )


@app.get("/api/payroll/{employee_id}/months")
def payroll_months(employee_id: str):

    try:
        return {
            "employee_id": employee_id,
            "months": get_payroll_months(employee_id)
        }

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )


@app.get("/api/payroll/{employee_id}/{month}")
def payroll_detail(employee_id: str, month: str):

    try:
        return get_payroll(employee_id, month)

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )


@app.post("/api/payroll/explain")
def payroll_explain(request: PayrollRequest):

    if request.previous_month >= request.current_month:
        raise HTTPException(
            status_code=400,
            detail="조회 대상 월은 비교 기준 월보다 이후여야 합니다."
        )

    try:
        return explain_payroll(
            employee_id=request.employee_id,
            previous_month=request.previous_month,
            current_month=request.current_month
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="급여 설명 생성 중 오류가 발생했습니다."
        )

from typing import Literal
from agents.payroll import chat_payroll


class PayrollChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class PayrollChatRequest(BaseModel):
    employee_id: str = Field(
        ...,
        min_length=1,
        max_length=30
    )
    question: str = Field(
        ...,
        min_length=1,
        max_length=2000
    )
    history: list[PayrollChatMessage] = Field(
        default_factory=list,
        max_length=20
    )

    session_id: str | None = None

@app.post("/api/payroll/chat")
def payroll_chat(request: PayrollChatRequest):

    # STEP 1. Prompt Log 생성
    log = start_prompt_log(
        employee_id=request.employee_id,
        session_id=request.session_id,
        agent_type="payroll",
        prompt=request.question,
    )

    try:

        # STEP 2. Payroll Agent 실행
        result = chat_payroll(
            employee_id=request.employee_id,
            question=request.question,
            history=[
                message.model_dump()
                for message in request.history
            ],
        )

        # STEP 3. 성공 로그 업데이트
        complete_prompt_log(
            log=log,
            response=result.get("answer", ""),
            model_name=(
                result.get("model")
                or result.get("model_name")
                or os.getenv("OPENAI_MODEL")
            ),
        )

        return result

    except HTTPException as e:

        fail_prompt_log(log, e)
        raise

    except ValueError as e:

        fail_prompt_log(log, e)

        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except Exception as e:

        # STEP 4. 실패 로그 업데이트
        fail_prompt_log(log, e)

        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="급여 답변 생성 중 오류가 발생했습니다.",
        )