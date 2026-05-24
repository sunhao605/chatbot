"use client";

import { ConversationItem } from "@/components/sidebar/ConversationItem";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChatStore } from "@/store/chatStore";

export function ConversationList() {
  const conversations = useChatStore((s) => s.conversations);
  const currentConversationId = useChatStore((s) => s.currentConversationId);

  if (conversations.length === 0) {
    return (
      <div className="px-3 py-6 text-center text-sm text-muted-foreground">
        暂无对话，点击上方新建
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1 px-2">
      <div className="space-y-1 pb-4">
        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            isActive={conversation.id === currentConversationId}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
