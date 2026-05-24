"use client";

import { Bot, RotateCcw, User } from "lucide-react";

import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { ReasoningBlock } from "@/components/chat/ReasoningBlock";
import { Button } from "@/components/ui/button";
import type { Message } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MessageItemProps {
  message: Message;
  isStreaming?: boolean;
  streamingPhase?: "idle" | "reasoning" | "content";
  showReasoning?: boolean;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
}

export function MessageItem({
  message,
  isStreaming = false,
  streamingPhase = "idle",
  showReasoning = false,
  isLastAssistant = false,
  onRegenerate,
}: MessageItemProps) {
  const isUser = message.role === "user";
  const showReasoningStreaming =
    showReasoning && isStreaming && isLastAssistant && streamingPhase === "reasoning";
  const showContentStreaming =
    isStreaming && isLastAssistant && streamingPhase === "content";
  const hasReasoning =
    showReasoning &&
    (Boolean(message.reasoning_content) || showReasoningStreaming);

  return (
    <div
      className={cn(
        "group flex gap-4 px-4 py-6 md:px-8",
        isUser ? "bg-transparent" : "bg-muted/20",
      )}
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-primary text-primary-foreground" : "bg-secondary",
        )}
      >
        {isUser ? <User className="size-4" /> : <Bot className="size-4" />}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-sm font-medium">
          {isUser ? "你" : "Assistant"}
        </div>

        {isUser ? (
          <div className="whitespace-pre-wrap leading-7">{message.content}</div>
        ) : (
          <>
            {hasReasoning && (
              <ReasoningBlock
                content={message.reasoning_content ?? ""}
                isStreaming={showReasoningStreaming}
                defaultOpen={Boolean(message.reasoning_content) || showReasoningStreaming}
              />
            )}

            {(message.content || showContentStreaming || !showReasoning) && (
              <div className="leading-7">
                {message.content ? (
                  <MarkdownContent content={message.content} />
                ) : (
                  <span className="text-muted-foreground animate-pulse">
                    {showReasoning && streamingPhase === "reasoning"
                      ? "正在思考..."
                      : "正在生成回答..."}
                  </span>
                )}
              </div>
            )}

            {!isStreaming && isLastAssistant && onRegenerate && (
              <div className="pt-2 opacity-0 transition-opacity group-hover:opacity-100">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1.5 text-muted-foreground"
                  onClick={onRegenerate}
                >
                  <RotateCcw className="size-3.5" />
                  重新生成
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
