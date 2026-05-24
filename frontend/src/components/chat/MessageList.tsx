"use client";

import { useEffect, useRef } from "react";

import { MessageItem } from "@/components/chat/MessageItem";
import type { Message, StreamingPhase } from "@/lib/types";

interface MessageListProps {
  messages: Message[];
  isStreaming: boolean;
  streamingPhase: StreamingPhase;
  showReasoning: boolean;
  onRegenerate?: () => void;
}

export function MessageList({
  messages,
  isStreaming,
  streamingPhase,
  showReasoning,
  onRegenerate,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming, streamingPhase]);

  const lastAssistantIndex = messages.findLastIndex((m) => m.role === "assistant");

  return (
    <div className="flex-1">
      {messages.map((message, index) => (
        <MessageItem
          key={message.id}
          message={message}
          isStreaming={isStreaming}
          streamingPhase={streamingPhase}
          showReasoning={showReasoning}
          isLastAssistant={index === lastAssistantIndex}
          onRegenerate={onRegenerate}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
