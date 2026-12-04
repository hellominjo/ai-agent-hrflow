
"use client";

import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  Send,
  BookOpen,
  LoaderCircle,
} from "lucide-react";

import { askHR } from "@/lib/api";
import ChatBubble from "./Chat";
import type { ChatMessage } from "@/types/policy";

const quickQuestions = [
  "연차는 며칠 주어지나요?",
  "육아휴직 기간은?",
  "교육비 지원 기준은?",
  "재택근무 신청 방법은?",
  "경조사 지원 기준은?",
];

interface Props {
  onFirstQuestion: () => void;
}

export default function PolicyChat({ onFirstQuestion }: Props) {

  const [question, setQuestion] = useState("");

  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pending = useRef(false);
  const firstQuestionStarted = useRef(false);
  const chatContainer = useRef<HTMLDivElement>(null);

  const markFirstQuestionStarted = () => {
    if (firstQuestionStarted.current) return;

    firstQuestionStarted.current = true;
    onFirstQuestion();
  };

  useEffect(() => {
    const container = chatContainer.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, loading, error]);

  const handleSend = async (
    value: string = question
  ) => {

    const text = value.trim();

    if (!text || pending.current) return;

    pending.current = true;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };

    setMessages((prev) => [
      ...prev,
      userMessage,
    ]);
    markFirstQuestionStarted();

    setQuestion("");
    setError("");
    setLoading(true);

    try {

      const response = await askHR(text);

      const aiMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        sources: response.sources || [],
        nextAction: response.next_action,
      };

      setMessages((prev) => [
        ...prev,
        aiMessage,
      ]);

    } catch (err) {

      console.error(err);

      setError(
        "답변을 가져오지 못했습니다. " +
        "API 연결 상태를 확인해주세요."
      );

    } finally {

      setLoading(false);
      pending.current = false;

    }
  };

  return (
    <section className="hr-policy-chat">     

      {/* Chat Messages */}
      <div
        className="hr-chat-messages"
        ref={chatContainer}
        role="log"
        aria-live="polite"
      >

        {messages.length === 0 && (
          <div className="hr-chat-empty">

            <BookOpen size={30} />

            <h3>어떤 규정이 궁금하신가요?</h3>

            <p>
              연차, 급여, 복리후생 등
              궁금한 인사규정을 질문해주세요.
            </p>

          </div>
        )}

        {messages.map((message) => (
          <ChatBubble
            key={message.id}
            message={message}
          />
        ))}

        {loading && (
          <div className="hr-chat-row assistant">

            <div className="hr-avatar assistant">
              AI
            </div>

            <div className="hr-bubble-ai hr-loading">
              <LoaderCircle
                size={16}
                className="animate-spin"
              />
              관련 인사규정을 검색하고 있습니다.
            </div>

          </div>
        )}

        {error && (
          <div
            className="hr-chat-error"
            role="alert"
          >
            {error}
          </div>
        )}

      </div>

      {/* Quick Questions */}
      <div className="hr-quick-questions">

        {quickQuestions.map((item) => (
          <button
            type="button"
            key={item}
            disabled={loading}
            onClick={() => handleSend(item)}
          >
            {item}
          </button>
        ))}

      </div>

      {/* Chat Input */}
      <form
        className="hr-chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
      >

        <input
          type="text"
          aria-label="인사규정 질문"
          placeholder="궁금한 인사규정을 질문하세요."
          value={question}
          onChange={(e) => {
            setQuestion(e.target.value);
          }}
          maxLength={4000}
          disabled={loading}
        />

        <button
          type="submit"
          aria-label="질문 전송"
          disabled={loading || !question.trim()}
        >
          {loading ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : (
            <Send size={18} />
          )}
        </button>

      </form>

    </section>
  );
}
