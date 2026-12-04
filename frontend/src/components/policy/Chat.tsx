
import Link from "next/link";

import type { ChatMessage } from "@/types/policy";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";


import { normalizeMarkdown } from "@/lib/markdown";

interface ChatBubbleProps {
  message: ChatMessage;
}

export default function ChatBubble({
  message,
}: ChatBubbleProps) {

  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="hr-chat-row user">
        <div className="hr-bubble-user">
          {message.content}
        </div>

        <div className="hr-avatar user">
          나
        </div>
      </div>
    );
  }

  return (
    <div className="hr-chat-row assistant">

      <div className="hr-avatar assistant">
        AI
      </div>

      <div className="hr-bubble-ai">

        <div className="hr-answer-text">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
             {normalizeMarkdown(message.content)}
          </ReactMarkdown>
        </div>

        {!!message.sources?.length && (
          <section className="hr-answer-section">

            <h4>참고자료</h4>

            <div className="hr-source-list">
              {message.sources.map((source, index) => (
                <details
                  key={source.id || index}
                  className="hr-source-detail"
                >
                  <summary>
                     {source.metadata?.source?.replace(/\.txt$/i, "") ||
                        source.metadata?.title ||
                        source.metadata?.document_title ||
                        source.title ||
                        "참고 규정"}

                    {" "}

                    {source.article || ""}
                  </summary>

                  {source.metadata?.version && (
                    <p>
                      규정 버전:
                      {" "}
                      {source.metadata.version}
                    </p>
                  )}

                  {source.content && (
                    <p>{source.content}</p>
                  )}
                </details>
              ))}
            </div>

          </section>
        )}

       {message.nextAction && (
          <Link
            href={message.nextAction.url}
            className="hr-next-action"
          >
            {message.nextAction.label}
          </Link>
        )}

      </div>
    </div>
  );
}
