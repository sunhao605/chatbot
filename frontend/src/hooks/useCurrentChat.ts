import { useMemo } from "react";

import { useChatStore } from "@/store/chatStore";

export function useCurrentChat() {
  const currentConversationId = useChatStore((s) => s.currentConversationId);
  const conversations = useChatStore((s) => s.conversations);
  const messagesByConversation = useChatStore((s) => s.messagesByConversation);

  const conversation = useMemo(
    () => conversations.find((c) => c.id === currentConversationId) ?? null,
    [conversations, currentConversationId],
  );

  const messages = useMemo(() => {
    if (!currentConversationId) return [];
    return messagesByConversation[currentConversationId] ?? [];
  }, [currentConversationId, messagesByConversation]);

  return { conversation, messages, currentConversationId };
}
