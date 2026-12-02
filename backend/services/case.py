import json
from pathlib import Path
from datetime import datetime, timezone

from database import supabase


CASE_TABLE = "hr_cases"
HISTORY_TABLE = "hr_case_history"

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
CASE_FILE = DATA_DIR / "hrcase.json"


# 1. Case 설정 파일 로딩
def load_case_types():
    if not CASE_FILE.exists():
        raise FileNotFoundError(
            f"Case 설정 파일을 찾을 수 없습니다: {CASE_FILE}"
        )

    with open(CASE_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


CASE_TYPES = load_case_types()


# 현재 시간
def now():
    return datetime.now(timezone.utc).isoformat()


# 2. Case 유형 조회
def get_case_types():
    return [
        {
            "case_type": key,
            **value,
        }
        for key, value in CASE_TYPES.items()
    ]


# 3. Case 유형별 Workflow 조회
def get_case_workflow(case_type: str):
    if case_type not in CASE_TYPES:
        raise ValueError("지원하지 않는 요청 유형입니다.")

    return CASE_TYPES[case_type]["workflow"]


# 4. 변경 가능한 상태 조회
def get_allowed_statuses(
    case_type: str,
    current_status: str,
):
    workflow = get_case_workflow(case_type)

    allowed = []

    if current_status in workflow:
        index = workflow.index(current_status)

        if index + 1 < len(workflow):
            allowed.append(workflow[index + 1])

    if current_status == "submitted":
        allowed.append("cancelled")

    if current_status == "reviewing":
        allowed.append("rejected")

    return allowed


# 5. Case 처리 이력 등록
def add_case_history(
    case_id: str,
    new_status: str,
    previous_status: str | None = None,
    actor_id: str | None = None,
    actor_type: str = "system",
    comment: str | None = None,
):
    data = {
        "case_id": case_id,
        "previous_status": previous_status,
        "new_status": new_status,
        "actor_id": actor_id,
        "actor_type": actor_type,
        "comment": comment,
    }

    response = (
        supabase.table(HISTORY_TABLE)
        .insert(data)
        .execute()
    )

    return response.data


# 6. Case 응답 데이터 구성
def enrich_case(case: dict):
    case_type = case["case_type"]

    config = CASE_TYPES.get(case_type, {})

    return {
        **case,
        "workflow": config.get("workflow", []),
        "approval_required": config.get(
            "approval_required", False
        ),
        "allowed_statuses": (
            get_allowed_statuses(
                case_type,
                case["status"],
            )
            if case_type in CASE_TYPES
            else []
        ),
    }


# 7. 신규 Case 생성
def create_case(
    employee_id: str,
    case_type: str,
    description: str,
    agent_type: str = "manual",
    session_id: str | None = None,
    prompt_log_id: str | None = None,
    title: str | None = None,
):
    employee_id = employee_id.strip()
    description = description.strip()

    if case_type not in CASE_TYPES:
        raise ValueError("지원하지 않는 요청 유형입니다.")

    if agent_type not in (
        "policy",
        "payroll",
        "manual",
    ):
        raise ValueError("지원하지 않는 Agent 유형입니다.")

    if not employee_id:
        raise ValueError("직원 ID가 필요합니다.")

    if not description:
        raise ValueError("요청 내용을 입력해주세요.")

    # AI 상담 로그 연결
    if prompt_log_id:
        log_response = (
            supabase.table("hr_prompt_logs")
            .select(
                "id, employee_id, session_id, agent_type"
            )
            .eq("id", prompt_log_id)
            .eq("employee_id", employee_id)
            .limit(1)
            .execute()
        )

        if not log_response.data:
            raise ValueError(
                "연결할 상담 기록을 찾을 수 없습니다."
            )

        log = log_response.data[0]

        session_id = log.get("session_id")
        agent_type = log.get("agent_type")

    config = CASE_TYPES[case_type]

    data = {
        "employee_id": employee_id,
        "case_type": case_type,
        "agent_type": agent_type,
        "session_id": session_id,
        "prompt_log_id": prompt_log_id,
        "title": (
            title.strip()
            if title and title.strip()
            else config["title"]
        ),
        "description": description,
        "department": config["department"],
        "status": "submitted",
    }

    response = (
        supabase.table(CASE_TABLE)
        .insert(data)
        .execute()
    )

    if not response.data:
        raise RuntimeError("Case 생성에 실패했습니다.")

    case = response.data[0]

    # 최초 접수 이력 등록
    add_case_history(
        case_id=case["id"],
        new_status="submitted",
        actor_id=employee_id,
        actor_type="employee",
        comment="신규 요청이 접수되었습니다.",
    )

    return enrich_case(case)


# 8. 직원별 Case 목록 조회
def get_cases(
    employee_id: str,
    status: str | None = None,
    case_type: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    limit = max(1, min(limit, 100))
    offset = max(0, offset)

    query = (
        supabase.table(CASE_TABLE)
        .select("*")
        .eq("employee_id", employee_id)
    )

    if status:
        query = query.eq("status", status)

    if case_type:
        query = query.eq("case_type", case_type)

    response = (
        query
        .order("created_at", desc=True)
        .order("id", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )

    return [
        enrich_case(case)
        for case in (response.data or [])
    ]


# 9. Case 상세 조회
def get_case(
    case_id: str,
    employee_id: str,
):
    response = (
        supabase.table(CASE_TABLE)
        .select("*")
        .eq("id", case_id)
        .eq("employee_id", employee_id)
        .limit(1)
        .execute()
    )

    if not response.data:
        raise ValueError("요청 정보를 찾을 수 없습니다.")

    return enrich_case(response.data[0])


# 10. Case 처리 이력 조회
def get_case_history(
    case_id: str,
    employee_id: str,
):
    # 요청 직원의 Case인지 확인
    get_case(case_id, employee_id)

    response = (
        supabase.table(HISTORY_TABLE)
        .select("*")
        .eq("case_id", case_id)
        .order("created_at")
        .execute()
    )

    return response.data or []


# 11. Case 상태 변경
# 담당자 처리 시뮬레이션용
def update_case_status(
    case_id: str,
    new_status: str,
    actor_id: str,
    actor_type: str = "hr",
    comment: str | None = None,
    resolution: str | None = None,
):
    if actor_type not in ("hr", "manager"):
        raise ValueError(
            "담당자만 상태를 변경할 수 있습니다."
        )

    if not actor_id.strip():
        raise ValueError("담당자 ID가 필요합니다.")

    if new_status == "cancelled":
        raise ValueError(
            "요청 취소는 직원 취소 기능을 이용해주세요."
        )

    response = (
        supabase.table(CASE_TABLE)
        .select("*")
        .eq("id", case_id)
        .limit(1)
        .execute()
    )

    if not response.data:
        raise ValueError("요청 정보를 찾을 수 없습니다.")

    case = response.data[0]

    previous_status = case["status"]
    case_type = case["case_type"]

    # JSON에 정의된 Workflow 기준 검증
    allowed = get_allowed_statuses(
        case_type,
        previous_status,
    )

    if new_status not in allowed:
        raise ValueError(
            f"{previous_status}에서 "
            f"{new_status}로 변경할 수 없습니다."
        )

    # 처리 완료 시 결과 필수
    if new_status == "completed":
        if not resolution or not resolution.strip():
            raise ValueError(
                "처리 결과를 입력해주세요."
            )

    # 반려 시 사유 필수
    if new_status == "rejected":
        if not comment or not comment.strip():
            raise ValueError(
                "반려 사유를 입력해주세요."
            )

    data = {
        "status": new_status,
        "assignee_id": actor_id,
    }

    if resolution is not None:
        data["resolution"] = resolution.strip()

    if new_status in (
        "completed",
        "rejected",
    ):
        data["completed_at"] = now()

    response = (
        supabase.table(CASE_TABLE)
        .update(data)
        .eq("id", case_id)
        .eq("status", previous_status)
        .execute()
    )

    if not response.data:
        raise RuntimeError(
            "상태 변경에 실패했습니다. "
            "현재 상태를 다시 확인해주세요."
        )

    add_case_history(
        case_id=case_id,
        previous_status=previous_status,
        new_status=new_status,
        actor_id=actor_id,
        actor_type=actor_type,
        comment=comment or resolution,
    )

    return enrich_case(response.data[0])


# 12. 직원의 Case 요청 취소
def cancel_case(
    case_id: str,
    employee_id: str,
):
    case = get_case(case_id, employee_id)

    if case["status"] != "submitted":
        raise ValueError(
            "접수 상태의 요청만 취소할 수 있습니다."
        )

    response = (
        supabase.table(CASE_TABLE)
        .update({
            "status": "cancelled",
            "completed_at": now(),
        })
        .eq("id", case_id)
        .eq("employee_id", employee_id)
        .eq("status", "submitted")
        .execute()
    )

    if not response.data:
        raise RuntimeError(
            "요청 취소에 실패했습니다."
        )

    add_case_history(
        case_id=case_id,
        previous_status="submitted",
        new_status="cancelled",
        actor_id=employee_id,
        actor_type="employee",
        comment="직원이 요청을 취소했습니다.",
    )

    return enrich_case(response.data[0])