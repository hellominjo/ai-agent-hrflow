
from collections import defaultdict
from statistics import mean
from datetime import datetime, timezone, timedelta

from database import supabase

TABLE_NAME = "hr_evaluations"
KST = timezone(timedelta(hours=9))


def save_evaluation(data: dict):
    response = (
        supabase
        .table(TABLE_NAME)
        .insert(data)
        .execute()
    )

    return response.data


def get_evaluations(
    model_name=None,
    model_type=None,
    start_date=None,
    end_date=None,
    limit=100,
    offset=0
):
    query = supabase.table(TABLE_NAME).select("*")

    if model_name:
        query = query.eq("model_name", model_name)

    if model_type:
        query = query.eq("model_type", model_type)

    if start_date:
        start = datetime.fromisoformat(
            start_date
        ).replace(tzinfo=KST)

        query = query.gte(
            "created_at", start.isoformat()
        )

    if end_date:
        end = datetime.fromisoformat(
            end_date
        ).replace(tzinfo=KST) + timedelta(days=1)

        query = query.lt(
            "created_at", end.isoformat()
        )

    response = (
        query
        .order("created_at", desc=True)
        .order("id", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )

    return response.data or []


def average(rows, field):
    values = [
        float(row[field])
        for row in rows
        if row.get(field) is not None
    ]

    return round(mean(values), 2) if values else None


def get_evaluation_summary(
    model_name=None,
    model_type=None,
    start_date=None,
    end_date=None
):
    rows = []
    offset = 0
    page_size = 500

    # 전체 평가 이력 페이지 단위 조회
    while True:
        page = get_evaluations(
            model_name=model_name,
            model_type=model_type,
            start_date=start_date,
            end_date=end_date,
            limit=page_size,
            offset=offset
        )

        rows.extend(page)

        if len(page) < page_size:
            break

        offset += page_size

    successful = [
        row for row in rows
        if row.get("status") == "success"
    ]

    groups = defaultdict(list)
    daily_groups = defaultdict(list)

    for row in successful:

        key = (
            row["model_name"],
            row["model_type"],
            row.get("judge_model"),
            row.get("evaluation_version")
        )

        groups[key].append(row)

        created = datetime.fromisoformat(
            row["created_at"].replace("Z", "+00:00")
        )

        date = created.astimezone(KST).date().isoformat()

        daily_groups[(date, *key)].append(row)

    def metrics(items):
        return {
            "count": len(items),
            "accuracy": average(items, "accuracy"),
            "faithfulness": average(items, "faithfulness"),
            "latency": average(items, "latency"),
            "retrieval_latency": average(
                items, "retrieval_latency"
            ),
            "total_tokens": average(items, "total_tokens"),
            "token_cost": average(items, "token_cost")
        }

    model_summary = []

    for key, items in groups.items():
        model, mode, judge, version = key

        model_summary.append({
            "model_name": model,
            "model_type": mode,
            "judge_model": judge,
            "evaluation_version": version,
            **metrics(items)
        })

    daily_summary = []

    for key, items in daily_groups.items():
        date, model, mode, judge, version = key

        daily_summary.append({
            "date": date,
            "model_name": model,
            "model_type": mode,
            "judge_model": judge,
            "evaluation_version": version,
            **metrics(items)
        })

    daily_summary.sort(key=lambda x: x["date"])

    return {
        "total_evaluations": len(rows),
        "successful_evaluations": len(successful),
        "failed_evaluations": len(rows) - len(successful),
        "models": model_summary,
        "daily": daily_summary
    }
