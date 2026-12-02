import type {
  HRCase,
  CaseType,
  CaseHistory,
  CaseCreateRequest,
  CaseResponse,
} from "@/types/case";

import { getSessionId } from "@/lib/api";

const API_URL = (
  process.env.AGENT_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export const EMPLOYEE_ID =
  process.env.EMPLOYEE_ID || "";


async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(
    `${API_URL}${path}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => null);

    throw new Error(
      typeof error?.detail === "string"
        ? error.detail
        : `Case API 호출 실패 (${response.status})`,
    );
  }

  return response.json();
}


// 1. 요청 유형 조회
export async function getCaseTypes() {
  const response = await request<
    CaseResponse<CaseType[]>
  >("/api/cases/types");

  return response.data;
}


// 2. 직원별 Case 조회
export async function getCases(
  employeeId = EMPLOYEE_ID,
) {
  const params = new URLSearchParams({
    employee_id: employeeId,
    limit: "100",
    offset: "0",
  });

  const response = await request<
    CaseResponse<HRCase[]>
  >(`/api/cases?${params}`);

  return response.data;
}


// 3. Case 생성
export async function createCase(
  data: Omit<CaseCreateRequest, "employee_id">,
) {
  const response = await request<
    CaseResponse<HRCase>
  >("/api/cases", {
    method: "POST",
    body: JSON.stringify({
      ...data,
      employee_id: EMPLOYEE_ID,
      session_id: data.session_id ?? getSessionId(),
      prompt_log_id: data.prompt_log_id ?? null,
    }),
  });

  return response.data;
}


// 4. Case 상세 조회
export async function getCase(
  caseId: string,
  employeeId = EMPLOYEE_ID,
) {
  const params = new URLSearchParams({
    employee_id: employeeId,
  });

  const response = await request<
    CaseResponse<HRCase>
  >(`/api/cases/${caseId}?${params}`);

  return response.data;
}


// 5. 처리 이력 조회
export async function getCaseHistory(
  caseId: string,
  employeeId = EMPLOYEE_ID,
) {
  const params = new URLSearchParams({
    employee_id: employeeId,
  });

  const response = await request<
    CaseResponse<CaseHistory[]>
  >(`/api/cases/${caseId}/history?${params}`);

  return response.data;
}


// 6. 요청 취소
export async function cancelCase(
  caseId: string,
) {
  const response = await request<
    CaseResponse<HRCase>
  >(`/api/cases/${caseId}/cancel`, {
    method: "POST",
    body: JSON.stringify({
      employee_id: EMPLOYEE_ID,
    }),
  });

  return response.data;
}