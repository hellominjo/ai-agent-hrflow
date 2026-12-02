import { getSessionId } from "@/lib/api";

const API_URL = (
  process.env.AGENT_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export const EMPLOYEE_ID =
  process.env.EMPLOYEE_ID || "";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {

  const response = await fetch(
    `${API_URL}${path}`,
    {
      cache: "no-store",
      ...options,
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      error?.detail || "API 요청에 실패했습니다."
    );
  }

  return response.json();
}

export interface Employee {
  employee_id: string;
  name: string;
  department: string;
  position: string;
  employment_type: string;
}

export interface PayrollItem {
  name: string;
  previous: number;
  current: number;
  difference: number;
}

export interface PayrollResult {
  employee_id: string;
  employee_name: string;
  department: string;
  previous_month: string;
  current_month: string;
  previous_total: number;
  current_total: number;
  difference: number;
  items: PayrollItem[];
  explanation: string;
}

export interface PayrollStatement {
  employee_id: string;
  month: string;
  items: Record<string, number>;
  total_payment: number;
  total_deduction: number;
  net_pay: number;
}

export function getEmployees() {
  return request<Employee[]>("/api/employees");
}

export function getEmployee(employeeId: string) {
  return request<Employee>(
    `/api/employees/${encodeURIComponent(employeeId)}`
  );
}

export function getPayrollMonths(employeeId: string) {
  return request<{
    employee_id: string;
    months: string[];
  }>(
    `/api/payroll/${encodeURIComponent(employeeId)}/months`
  );
}

export function getPayroll(
  employeeId: string,
  month: string
) {
  return request<PayrollStatement>(
    `/api/payroll/${encodeURIComponent(employeeId)}/${encodeURIComponent(month)}`
  );
}

export function explainPayroll(
  employeeId: string,
  previousMonth: string,
  currentMonth: string
) {
  return request<PayrollResult>(
    "/api/payroll/explain",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        employee_id: employeeId,
        previous_month: previousMonth,
        current_month: currentMonth,
      }),
    }
  );
}

export function getCurrentEmployee() {
  return getEmployee(EMPLOYEE_ID);
}

export function getCurrentEmployeePayrollMonths() {
  return getPayrollMonths(EMPLOYEE_ID);
}

export function getCurrentEmployeePayroll(month: string) {
  return getPayroll(EMPLOYEE_ID, month);
}

export function explainCurrentEmployeePayroll(
  previousMonth: string,
  currentMonth: string
) {
  return explainPayroll(
    EMPLOYEE_ID,
    previousMonth,
    currentMonth
  );
}

export interface PayrollChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface PayrollChatResponse {
  intent: string;
  employee_id?: string;
  answer: string;
  data: Record<string, unknown> | null;
  suggestions: string[];
  next_action?: {
    label: string;
    url: string;
  };
}

export async function chatPayroll(
  question: string,
  history: {
    role: "user" | "assistant";
    content: string;
  }[] = []
): Promise<PayrollChatResponse> {

  return request<PayrollChatResponse>(
    "/api/payroll/chat",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        employee_id: EMPLOYEE_ID,
        question,
        history: history.slice(-6),
        session_id: getSessionId(),
      }),
    }
  );
}