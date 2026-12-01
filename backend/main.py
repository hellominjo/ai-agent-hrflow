import os
from dotenv import load_dotenv

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


load_dotenv()

app = FastAPI(title="HR Flow API")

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


@app.post("/api/chat")
def chat(request: ChatRequest):
    return ask_hr(request.question)


from typing import Literal
from pydantic import BaseModel, Field
from evaluation.comparator import compare_models


ModelMode = Literal[
    "base",
    "rag",
    "fine_tuning",
    "rag_fine_tuning"
]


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
