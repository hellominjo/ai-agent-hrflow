# HR Flow – HR Workflow AI Agent

> 복잡한 규정은 쉽게, 반복되는 업무는 가볍게
> HR 업무를 간결하게 만드는 AI Agent. Making HR simpler, together.

## Overview

HR Flow Agent는 사내 인사 규정을 바탕으로 직원의 질문에 답하고, 다양한 AI 모델의 응답을 비교·평가하는 서비스입니다.

## Key Features

- **HR 규정 RAG**: 사내 인사 규정을 검색해 답변 근거로 활용
- **인사 규정 챗봇**: 자연어로 인사 규정을 질문 및 제공
- **급여 관리 챗봇**: 급여 정보와 변동 내역 안내
- **HR Workflow**: HR 요청 및 승인 절차 UX
- **HRMS 연동**: 사내 HR 시스템과 데이터 연동 UX

## AI Agent & Model

| Feature | Description |
|---|---|
| HR 규정 API (`/api/chat`) | Supabase 벡터 검색으로 관련 규정을 찾고, 검색 결과를 바탕으로 답변 |
| 모델 비교 API (`/api/compare`) | Base LLM, RAG, Fine-tuning 조합의 답변을 생성 및 비교 |
| Fine-tuning | Google Colab에서 QLoRA로 Qwen2.5-7B-Instruct 기반 LoRA 어댑터를 학습 |
| 답변 평가 | 평가 모델이 답변의 정확도와 규정 근거 충실도를 평가 |
| 평가 결과 저장 | 모델 응답과 성능 지표를 Supabase에 저장하고 조회 |

## Tech Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Python, FastAPI
- AI: OpenAI-compatible API, RAG, LoRA fine-tuning
- Database: Supabase, PostgreSQL, pgvector

## Project Structure

```text
ai-agent-hrflow/
├── backend/         # API, RAG, 모델 평가 등
├── frontend/        # 사용자 화면
├── fine-tuning/     # Colab 학습 데이터 및 LoRA 모델
├── Prototype.html   # 서비스 프로토타입
├── Blueprint.html   # 서비스 UI/UX
└── README.md
```

## Project Status

🚧 Under Development

## Disclaimer

본 서비스는 AI Agent의 기술적 가능성과 활용성을 검증하기 위한 PoC로 제작되었으며, AI가 제공하는 답변은 참고용으로 실제 업무 판단이나 승인 절차를 대체하지 않습니다.

## About

Developed for AI Agent PoC validation.
