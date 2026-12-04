import os
import traceback

from typing import Literal
from uuid import UUID

from dotenv import load_dotenv

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from fastapi import HTTPException, Query, Request
from pydantic import BaseModel, Field

from agents import case as case_agent
from agents.policy import chat_policy
from agents.payroll import explain_payroll

from services.payroll import (
    get_employees,
    get_employee,
    get_payroll,
    get_payroll_months
)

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
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get(
    "/",
    tags=["HR Flow"],
    summary="메인",
)

def root():
    return {
        "service": "HR Flow",
        "status": "running"
    }

@app.get(
    "/helath",
    tags=["HR Flow"],
    summary="서비스 확인",
)
def health():
    return {
        "status": "ok",
        "service": "HR Flow Agent",
        "version": "0.1.0"
    }



from pydantic import BaseModel
from rag.engine import ask_hr


class ChatRequest(BaseModel):
    question: str
    employee_id: str | None = None
    session_id: str | None = None


@app.post(
    "/api/policy/chat",
    tags=["Policy Agent"],
    summary="인사규정 문의",
)
def chat(request: ChatRequest):

    # STEP 1. Prompt Log 생성
    log = start_prompt_log(
        employee_id=request.employee_id,
        session_id=request.session_id,
        agent_type="policy",
        prompt=request.question,
    )

    try:

        # STEP 2. RAG 규정 답변 생성
        rag_result = ask_hr(request.question)

        # STEP 3. Policy Agent 실행
        result = chat_policy(
            question=request.question,
            rag_result=rag_result,
        )

        # STEP 4. 성공 로그 업데이트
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

        # STEP 5. 실패 로그 업데이트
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


@app.get(
    "/api/compare",
    tags=["Model Evaluation"],
    summary="AI 모델 비교",
)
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

@app.get(
    "/api/evaluations",
    tags=["Model Evaluation"],
    summary="AI 모델 평가",
)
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

@app.get(
    "/api/evaluations/summary",
    tags=["Model Evaluation"],
    summary="AI 모델 비교 결과",
)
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

@app.get(
    "/api/employees",
    tags=["HR Flow"],
    summary="직원 정보",
)
def employees():

    return get_employees()

@app.get(
    "/api/employees/{employee_id}",
    tags=["HR Flow"],
    summary="직원 상세 조회",
)
def employee_detail(employee_id: str):

    try:
        return get_employee(employee_id)

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )

@app.get(
   "/api/payroll/{employee_id}/months",
    tags=["Payroll Agent"],
    summary="월별 급여 조회",
)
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


@app.get(
   "/api/payroll/{employee_id}/{month}",
    tags=["Payroll Agent"],
    summary="급여 내역 상세 조회",
)
def payroll_detail(employee_id: str, month: str):

    try:
        return get_payroll(employee_id, month)

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )

@app.post(
   "/api/payroll/explain",
    tags=["Payroll Agent"],
    summary="급여 내역 설명",
)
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

@app.post(
   "/api/payroll/chat",
    tags=["Payroll Agent"],
    summary="급여 명세서 문의",
)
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

# Case 생성 요청
class CaseCreateRequest(BaseModel):
    employee_id: str = Field(
        min_length=1,
        max_length=30,
    )

    case_type: str

    description: str = Field(
        min_length=1,
        max_length=4000,
    )

    agent_type: Literal[
        "policy",
        "payroll",
        "manual",
    ] = "manual"

    session_id: str | None = None
    prompt_log_id: UUID | None = None

    title: str | None = Field(
        default=None,
        max_length=100,
    )


# Case 상태 변경 요청
class CaseStatusRequest(BaseModel):
    new_status: Literal[
        "reviewing",
        "approved",
        "processing",
        "completed",
        "rejected",
    ]

    actor_id: str = Field(
        min_length=1,
        max_length=30,
    )

    actor_type: Literal[
        "hr",
        "manager",
    ] = "hr"

    comment: str | None = Field(
        default=None,
        max_length=4000,
    )

    resolution: str | None = Field(
        default=None,
        max_length=4000,
    )


# Case 취소 요청
class CaseCancelRequest(BaseModel):
    employee_id: str = Field(
        min_length=1,
        max_length=30,
    )


# ========================================
# Case Agent API
# ========================================

# 로컬 PoC 전용 접근 제한
def check_case_demo_access(request: Request):
    enabled = os.getenv(
        "CASE_DEMO_ENABLED", "false").lower() == "true"

    if not enabled:
        raise HTTPException(
            status_code=403,
            detail="Case 테스트 API가 비활성화되어 있습니다.",
    )

    allow_remote = (
        os.getenv("CASE_REMOTE_ENABLED", "false").lower()
        == "true"
    )

    if not allow_remote:
        if not request.client or request.client.host not in (
            "127.0.0.1",
            "::1",
        ):
            raise HTTPException(
                status_code=403,
                detail="로컬 테스트 환경에서만 사용할 수 있습니다.",
            )


# 1. Case 유형 조회
@app.get(
    "/api/cases/types",
    tags=["Case Agent"],
    summary="요청 유형 및 Workflow 조회",
)
def case_types_api(request: Request):
    check_case_demo_access(request)

    return case_agent.get_case_types()


# 2. 신규 Case 생성
@app.post(
    "/api/cases",
    tags=["Case Agent"],
    summary="신규 업무 요청 등록",
    status_code=201,
)
def create_case_api(
    body: CaseCreateRequest,
    request: Request,
):
    check_case_demo_access(request)

    try:
        return case_agent.create_case(
            employee_id=body.employee_id,
            case_type=body.case_type,
            description=body.description,
            agent_type=body.agent_type,
            session_id=body.session_id,
            prompt_log_id=(
                str(body.prompt_log_id)
                if body.prompt_log_id
                else None
            ),
            title=body.title,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except Exception:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="Case 생성에 실패했습니다.",
        )


# 3. 직원별 Case 목록 조회
@app.get(
    "/api/cases",
    tags=["Case Agent"],
    summary="직원별 업무 요청 목록 조회",
)
def get_cases_api(
    request: Request,
    employee_id: str = Query(...),
    status: str | None = None,
    case_type: str | None = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    check_case_demo_access(request)

    try:
        return case_agent.get_cases(
            employee_id=employee_id,
            status=status,
            case_type=case_type,
            limit=limit,
            offset=offset,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except Exception:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="Case 목록 조회에 실패했습니다.",
        )


# 4. Case 상세 조회
@app.get(
    "/api/cases/{case_id}",
    tags=["Case Agent"],
    summary="업무 요청 상세 조회",
)
def get_case_api(
    case_id: UUID,
    request: Request,
    employee_id: str = Query(...),
):
    check_case_demo_access(request)

    try:
        return case_agent.get_case(
            case_id=str(case_id),
            employee_id=employee_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="Case 상세 조회에 실패했습니다.",
        )


# 5. Case 처리 이력 조회
@app.get(
    "/api/cases/{case_id}/history",
    tags=["Case Agent"],
    summary="업무 요청 처리 이력 조회",
)
def case_history_api(
    case_id: UUID,
    request: Request,
    employee_id: str = Query(...),
):
    check_case_demo_access(request)

    try:
        return case_agent.get_case_history(
            case_id=str(case_id),
            employee_id=employee_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="처리 이력 조회에 실패했습니다.",
        )


# 6. 담당자 처리 상태 변경
@app.patch(
    "/api/cases/{case_id}/status",
    tags=["Case Agent"],
    summary="담당자 처리 상태 변경 (테스트)",
)
def update_case_status_api(
    case_id: UUID,
    body: CaseStatusRequest,
    request: Request,
):
    check_case_demo_access(request)

    try:
        return case_agent.update_case_status(
            case_id=str(case_id),
            new_status=body.new_status,
            actor_id=body.actor_id,
            actor_type=body.actor_type,
            comment=body.comment,
            resolution=body.resolution,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except Exception:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="처리 상태 변경에 실패했습니다.",
        )


# 7. 직원 요청 취소
@app.post(
    "/api/cases/{case_id}/cancel",
    tags=["Case Agent"],
    summary="직원 업무 요청 취소",
)
def cancel_case_api(
    case_id: UUID,
    body: CaseCancelRequest,
    request: Request,
):
    check_case_demo_access(request)

    try:
        return case_agent.cancel_case(
            case_id=str(case_id),
            employee_id=body.employee_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except Exception:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="Case 취소에 실패했습니다.",
        )