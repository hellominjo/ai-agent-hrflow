from services import case as case_service
from services.payroll import get_employee


# 직원 정보 검증
def validate_employee(employee_id: str):
    if not employee_id or not employee_id.strip():
        raise ValueError("직원 ID가 필요합니다.")

    employee = get_employee(employee_id)

    if not employee:
        raise ValueError("직원 정보를 찾을 수 없습니다.")

    return employee


# 1. Case 유형 조회
def get_case_types():
    return {
        "success": True,
        "data": case_service.get_case_types(),
    }


# 2. 신규 Case 생성
def create_case(
    employee_id: str,
    case_type: str,
    description: str,
    agent_type: str = "manual",
    session_id: str | None = None,
    prompt_log_id: str | None = None,
    title: str | None = None,
):
    validate_employee(employee_id)

    case = case_service.create_case(
        employee_id=employee_id,
        case_type=case_type,
        description=description,
        agent_type=agent_type,
        session_id=session_id,
        prompt_log_id=prompt_log_id,
        title=title,
    )

    return {
        "success": True,
        "message": "요청이 정상적으로 접수되었습니다.",
        "data": case,
    }


# 3. 직원별 Case 목록 조회
def get_cases(
    employee_id: str,
    status: str | None = None,
    case_type: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    validate_employee(employee_id)

    cases = case_service.get_cases(
        employee_id=employee_id,
        status=status,
        case_type=case_type,
        limit=limit,
        offset=offset,
    )

    return {
        "success": True,
        "employee_id": employee_id,
        "count": len(cases),
        "data": cases,
    }


# 4. Case 상세 조회
def get_case(
    case_id: str,
    employee_id: str,
):
    validate_employee(employee_id)

    case = case_service.get_case(
        case_id=case_id,
        employee_id=employee_id,
    )

    history = case_service.get_case_history(
        case_id=case_id,
        employee_id=employee_id,
    )

    return {
        "success": True,
        "data": {
            **case,
            "history": history,
        },
    }


# 5. Case 처리 이력 조회
def get_case_history(
    case_id: str,
    employee_id: str,
):
    validate_employee(employee_id)

    history = case_service.get_case_history(
        case_id=case_id,
        employee_id=employee_id,
    )

    return {
        "success": True,
        "case_id": case_id,
        "data": history,
    }


# 6. 담당자 처리 상태 변경
def update_case_status(
    case_id: str,
    new_status: str,
    actor_id: str,
    actor_type: str = "hr",
    comment: str | None = None,
    resolution: str | None = None,
):
    case = case_service.update_case_status(
        case_id=case_id,
        new_status=new_status,
        actor_id=actor_id,
        actor_type=actor_type,
        comment=comment,
        resolution=resolution,
    )

    return {
        "success": True,
        "message": "처리 상태가 변경되었습니다.",
        "data": case,
    }


# 7. 직원 요청 취소
def cancel_case(
    case_id: str,
    employee_id: str,
):
    validate_employee(employee_id)

    case = case_service.cancel_case(
        case_id=case_id,
        employee_id=employee_id,
    )

    return {
        "success": True,
        "message": "요청이 취소되었습니다.",
        "data": case,
    }