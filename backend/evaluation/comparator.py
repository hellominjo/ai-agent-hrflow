
import os
import json
import uuid
import time
import logging

from dotenv import load_dotenv

from llm.provider import generate_answer
from rag.retriever import retrieve
from evaluation.evaluator import evaluate_answer
from evaluation.repository import save_evaluation

load_dotenv()

logger = logging.getLogger(__name__)

MODES = {
    "base": {
        "name": "Base LLM",
        "rag": False,
        "fine_tuned": False
    },
    "rag": {
        "name": "RAG",
        "rag": True,
        "fine_tuned": False
    },
    "fine_tuning": {
        "name": "Fine-tuning",
        "rag": False,
        "fine_tuned": True
    },
    "rag_fine_tuning": {
        "name": "RAG + Fine-tuning",
        "rag": True,
        "fine_tuned": True
    }
}


def compare_models(
    question: str,
    reference: str = "",
    modes=None
):

    if modes is None:
        modes = ["base", "rag"]

    run_id = str(uuid.uuid4())
    results = []

    judge_model = os.getenv("JUDGE_MODEL")
    evaluation_version = "v1.0"

    documents = []
    rag_context = ""
    retrieval_latency = None
    retrieval_error = None

    # 1. RAG 검색
    if any(MODES[mode]["rag"] for mode in modes):

        try:
            start = time.perf_counter()

            documents = retrieve(question)

            retrieval_latency = round(
                time.perf_counter() - start, 3
            )

            rag_context = (
                json.dumps(
                    documents,
                    ensure_ascii=False,
                    default=str
                )
                if documents else ""
            )

        except Exception as e:
            retrieval_error = str(e)
            logger.exception("RAG retrieval failed")

    # 2. 모델별 비교 실험
    for mode in modes:

        config = MODES[mode]

        context = rag_context if config["rag"] else ""

        model_name = (
            os.getenv("FINE_TUNED_MODEL")
            if config["fine_tuned"]
            else os.getenv("BASE_MODEL")
        )

        record = {
            "run_id": run_id,
            "question": question,
            "reference_answer": reference,
            "model_type": mode,
            "model_name": model_name or "unconfigured",
            "judge_model": judge_model,
            "evaluation_version": evaluation_version,
            "retrieval_latency": (
                retrieval_latency if config["rag"] else None
            ),
            "sources": documents if config["rag"] else [],
            "status": "success"
        }

        result = {
            "mode": mode,
            "name": config["name"]
        }

        try:
            if config["rag"] and retrieval_error:
                raise RuntimeError(retrieval_error)

            # 3. 답변 생성
            start = time.perf_counter()

            response = generate_answer(
                question=question,
                context=context,
                fine_tuned=config["fine_tuned"]
            )

            latency = round(
                time.perf_counter() - start, 3
            )

            record.update({
                "model_name": response["model"],
                "generated_answer": response["answer"],
                "latency": latency,
                "input_tokens": response.get("input_tokens"),
                "output_tokens": response.get("output_tokens"),
                "total_tokens": response.get("total_tokens"),
                "token_cost": None
            })

            result.update({
                **response,
                "latency": latency,
                "retrieval_latency": record["retrieval_latency"],
                "sources": record["sources"]
            })

            # 4. 답변 평가
            evaluation = evaluate_answer(
                question=question,
                answer=response["answer"],
                reference=reference,
                context=context
            )

            record.update({
                "accuracy": evaluation["accuracy"],
                "faithfulness": evaluation["faithfulness"],
                "evaluation_reason": evaluation["reason"]
            })

            result.update(evaluation)

        except Exception as e:

            logger.exception(
                "Evaluation failed: %s", mode
            )

            record.update({
                "status": "failed",
                "error_message": type(e).__name__
            })

            result.update({
                "error": "모델 호출 또는 평가 실패",
                "error_type": type(e).__name__
            })

        # 5. Supabase 평가 결과 저장
        try:
            saved = save_evaluation(record)

            result["saved"] = True
            result["evaluation_id"] = (
                saved[0]["id"] if saved else None
            )

        except Exception:
            logger.exception("Supabase insert failed")

            result["saved"] = False
            result["storage_error"] = str(e)
            result["storage_error_type"] = type(e).__name__
            result["storage_error_code"] = getattr(e, "code", None)

        result["status"] = record["status"]

        results.append(result)

    return {
        "run_id": run_id,
        "question": question,
        "reference": reference,
        "judge_model": judge_model,
        "evaluation_version": evaluation_version,
        "results": results
    }
