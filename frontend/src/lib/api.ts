import type { PolicyResponse } from "@/types/policy";

const API_URL = (
  process.env.AGENT_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

const EMPLOYEE_ID = process.env.EMPLOYEE_ID || "";

// ==========================================
// Session ID 관리
// ==========================================

export function getSessionId(): string {
  const storageKey = "hrflow_session_id";

  let sessionId = sessionStorage.getItem(storageKey);

  if (!sessionId) {
    sessionId = crypto.randomUUID();

    sessionStorage.setItem(storageKey, sessionId);
  }

  return sessionId;
}

// ==========================================
// Policy Agent API
// ==========================================

export async function askHR(
  question: string
): Promise<PolicyResponse> {

  const response = await fetch(
    `${API_URL}/api/policy/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        question,
        employee_id: EMPLOYEE_ID,
        session_id: getSessionId(),
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `인사규정 API 호출 실패 (${response.status})`
    );
  }

  const data: PolicyResponse =
    await response.json();

  if (typeof data.answer !== "string") {
    throw new Error(
      "API 응답 형식이 올바르지 않습니다."
    );
  }

  return data;
}