"use client";

import { ConversationList } from "@/components/sidebar/ConversationList";
import { NewChatButton } from "@/components/sidebar/NewChatButton";

export function SidebarContent() {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b p-4">
        <h1 className="mb-4 text-lg font-semibold">Chatbot</h1>
        <NewChatButton />
      </div>
      <ConversationList />
    </div>
  );
}
