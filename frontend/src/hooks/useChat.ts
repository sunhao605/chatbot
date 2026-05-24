"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { streamChat } from "@/lib/api";
import { useChatStore } from "@/store/chatStore";

export function useChat() {
  const abortRef = useRef<AbortController | null>(null);

  const {
    isStreaming,
    streamingPhase,
    error,
    getCurrentConversation,
    getCurrentMessages,
    getModelInfo,
    appendMessage,
    updateMessage,
    updateConversationTitle,
    touchConversation,
    refreshConversations,
    setIsStreaming,
    setStreamingPhase,
    setError,
    removeLastAssistantMessage,
  } = useChatStore();

  const sendMessage = useCallback(
    async (content: string, options?: { regenerate?: boolean }) => {
      const conversation = getCurrentConversation();
      if (!conversation || !content.trim() || isStreaming) return;

      const conversationId = conversation.id;
      const model = conversation.model;
      const supportsReasoning = getModelInfo(model)?.supports_reasoning ?? false;
      const isRegenerate = options?.regenerate ?? false;

      if (isRegenerate) {
        removeLastAssistantMessage();
      }

      setError(null);
      setIsStreaming(true);
      setStreamingPhase("idle");

      const isFirstMessage = !isRegenerate && getCurrentMessages().length === 0;

      if (!isRegenerate) {
        appendMessage({
          id: crypto.randomUUID(),
          conversation_id: conversationId,
          role: "user",
          content: content.trim(),
          created_at: new Date().toISOString(),
        });
      }

      const assistantId = crypto.randomUUID();
      appendMessage({
        id: assistantId,
        conversation_id: conversationId,
        role: "assistant",
        content: "",
        reasoning_content: supportsReasoning ? "" : undefined,
        created_at: new Date().toISOString(),
      });

      abortRef.current = new AbortController();

      try {
        for await (const event of streamChat(conversationId, content.trim(), {
          regenerate: isRegenerate,
          model,
          signal: abortRef.current.signal,
        })) {
          if (event.type === "reasoning") {
            setStreamingPhase("reasoning");
            updateMessage(assistantId, (m) => ({
              ...m,
              reasoning_content: (m.reasoning_content ?? "") + event.content,
            }));
          } else if (event.type === "content") {
            setStreamingPhase("content");
            updateMessage(assistantId, (m) => ({
              ...m,
              content: m.content + event.content,
            }));
          } else if (event.type === "error") {
            setError(event.message);
            toast.error(event.message);
          } else if (event.type === "done") {
            updateMessage(assistantId, (m) => ({ ...m, id: event.message_id }));
          }
        }

        if (isFirstMessage) {
          const title =
            content.trim().length <= 30
              ? content.trim()
              : `${content.trim().slice(0, 30)}...`;
          updateConversationTitle(conversationId, title);
        }

        touchConversation(conversationId);
        await refreshConversations();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          toast.info("已停止生成");
          await refreshConversations();
        } else {
          const message = err instanceof Error ? err.message : "发送失败";
          setError(message);
          toast.error(message);
        }
      } finally {
        setIsStreaming(false);
        setStreamingPhase("idle");
        abortRef.current = null;
      }
    },
    [
      appendMessage,
      getCurrentConversation,
      getCurrentMessages,
      getModelInfo,
      isStreaming,
      refreshConversations,
      removeLastAssistantMessage,
      setError,
      setIsStreaming,
      setStreamingPhase,
      touchConversation,
      updateConversationTitle,
      updateMessage,
    ],
  );

  const stopGenerating = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const regenerate = useCallback(() => {
    const messages = getCurrentMessages();
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    void sendMessage(lastUser.content, { regenerate: true });
  }, [getCurrentMessages, sendMessage]);

  return {
    isStreaming,
    streamingPhase,
    error,
    sendMessage,
    stopGenerating,
    regenerate,
  };
}
