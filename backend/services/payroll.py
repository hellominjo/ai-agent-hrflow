import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def load_json(filename: str):
    path = DATA_DIR / filename

    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def get_employees():
    return load_json("employees.json")


def get_employee(employee_id: str):

    employee_id = employee_id.strip().upper()

    for employee in get_employees():

        if employee["employee_id"] == employee_id:
            return employee

    raise ValueError("등록되지 않은 사원번호입니다.")


def get_payroll_months(employee_id: str):

    employee = get_employee(employee_id)
    records = load_json("payroll.json")

    return sorted(
        {
            record["month"]
            for record in records
            if record["employee_id"] == employee["employee_id"]
        },
        reverse=True
    )


def get_payroll(employee_id: str, month: str):

    employee = get_employee(employee_id)
    records = load_json("payroll.json")

    for record in records:

        if (
            record["employee_id"] == employee["employee_id"]
            and record["month"] == month
        ):

            items = record["items"]

            return {
                **record,
                "total_payment": sum(
                    v for v in items.values() if v > 0
                ),
                "total_deduction": sum(
                    -v for v in items.values() if v < 0
                ),
                "net_pay": sum(items.values())
            }

    raise ValueError("해당 월의 급여명세서가 없습니다.")


def compare_payroll(
    employee_id: str,
    previous_month: str,
    current_month: str
):

    employee = get_employee(employee_id)

    previous = get_payroll(employee_id, previous_month)
    current = get_payroll(employee_id, current_month)

    previous_items = previous["items"]
    current_items = current["items"]

    names = dict.fromkeys([
        *previous_items.keys(),
        *current_items.keys()
    ])

    items = []

    for name in names:

        previous_amount = previous_items.get(name, 0)
        current_amount = current_items.get(name, 0)

        items.append({
            "name": name,
            "previous": previous_amount,
            "current": current_amount,
            "difference": current_amount - previous_amount
        })

    return {
        "employee_id": employee["employee_id"],
        "employee_name": employee["name"],
        "department": employee["department"],
        "previous_month": previous_month,
        "current_month": current_month,
        "previous_total": previous["net_pay"],
        "current_total": current["net_pay"],
        "difference": current["net_pay"] - previous["net_pay"],
        "items": items
    }