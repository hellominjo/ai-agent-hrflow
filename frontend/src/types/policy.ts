export interface PolicySource {
  id?: string;
  document_id?: string;
  title?: string;
  article?: string;
  content?: string;
  similarity?: number;

  metadata?: {
    title?: string;
    document_title?: string;
    source?: string;  // 추가
    version?: string;
    category?: string;
  };
}

export interface PolicyResponse {
  answer: string;
  sources?: PolicySource[];
  next_action?: NextAction | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: PolicySource[];
  nextAction?: NextAction | null;
}

export interface NextAction {
  label: string;
  url: string;
}