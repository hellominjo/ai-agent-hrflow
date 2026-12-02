export type CaseStatus =
  | "submitted"
  | "reviewing"
  | "approved"
  | "processing"
  | "completed"
  | "rejected"
  | "cancelled";

export type CaseAgentType =
  | "manual"
  | "policy"
  | "payroll";

export type CaseFilter =
  | "all"
  | "submitted"
  | "active"
  | "completed"
  | "closed";

export interface CaseType {
  case_type: string;
  title: string;
  department: string;
  approval_required: boolean;
  workflow: CaseStatus[];
  status_messages?: Partial<Record<CaseStatus, string>>;
}

export interface CaseHistory {
  id: string;
  case_id: string;
  previous_status: CaseStatus | null;
  new_status: CaseStatus;
  actor_id: string | null;
  actor_type: string;
  comment: string | null;
  created_at: string;
}

export interface HRCase {
  id: string;
  case_number: string;
  employee_id: string;
  case_type: string;
  agent_type: CaseAgentType;
  session_id: string | null;
  prompt_log_id: string | null;

  title: string;
  description: string;
  department: string;
  assignee_id: string | null;

  status: CaseStatus;
  resolution: string | null;

  approval_required: boolean;
  workflow: CaseStatus[];
  allowed_statuses: CaseStatus[];

  created_at: string;
  updated_at: string;
  completed_at: string | null;

  history?: CaseHistory[];
}

export interface CaseCreateRequest {
  employee_id: string;
  case_type: string;
  description: string;
  agent_type: CaseAgentType;
  session_id?: string | null;
  prompt_log_id?: string | null;
  title?: string;
}

export interface CaseResponse<T> {
  success: boolean;
  message?: string;
  count?: number;
  data: T;
}

export const CASE_STATUS_LABELS: Record<
  CaseStatus,
  string
> = {
  submitted: "요청 접수",
  reviewing: "담당자 검토",
  approved: "승인 완료",
  processing: "업무 처리",
  completed: "처리 완료",
  rejected: "반려",
  cancelled: "취소",
};

export const CASE_STATUS_MESSAGES: Record<
  CaseStatus,
  string
> = {
  submitted: "",
  reviewing: "인사팀에서 요청 내용을 검토하고 있습니다.",
  approved: "요청이 승인되었습니다.",
  processing: "담당자가 요청 업무를 처리하고 있습니다.",
  completed: "요청 처리가 완료되었습니다.",
  rejected: "요청이 반려되었습니다. 상세 내용을 확인해주세요.",
  cancelled: "요청이 취소되었습니다.",
};

export function formatCaseDate(
  value: string,
  detail = false,
): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
  };

  if (detail) {
    options.year = "numeric";
    options.hour = "2-digit";
    options.minute = "2-digit";
    options.hour12 = false;
  }

  const parts = new Intl.DateTimeFormat(
    "ko-KR",
    options,
  ).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  const shortDate = `${get("month")}.${get("day")}`;

  return detail
    ? `${get("year")}.${shortDate} ${get("hour")}:${get("minute")}`
    : shortDate;
}