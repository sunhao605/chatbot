"use client";

import { ChevronDown, Menu } from "lucide-react";
import { toast } from "sonner";

import { ChatInput } from "@/components/chat/ChatInput";
import { MessageList } from "@/components/chat/MessageList";
import { StreamingIndicator } from "@/components/chat/StreamingIndicator";
import { WelcomeScreen } from "@/components/chat/WelcomeScreen";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useChat } from "@/hooks/useChat";
import { useCurrentChat } from "@/hooks/useCurrentChat";
import type { ModelId } from "@/lib/types";
import { useChatStore } from "@/store/chatStore";

interface ChatAreaProps {
  onOpenSidebar: () => void;
}

export function ChatArea({ onOpenSidebar }: ChatAreaProps) {
  const { conversation, messages } = useCurrentChat();
  const models = useChatStore((s) => s.models);
  const getModelInfo = useChatStore((s) => s.getModelInfo);
  const setConversationModel = useChatStore((s) => s.setConversationModel);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const createConversation = useChatStore((s) => s.createConversation);
  const currentConversationId = useChatStore((s) => s.currentConversationId);

  const { sendMessage, stopGenerating, regenerate, streamingPhase, error } =
    useChat();

  const handleSend = async (content: string) => {
    if (!currentConversationId) {
      await createConversation();
    }
    await sendMessage(content);
  };

  const currentModel = conversation ? getModelInfo(conversation.model) : undefined;
  const supportsReasoning = currentModel?.supports_reasoning ?? false;
  const canChangeModel = messages.length === 0;

  const handleModelChange = async (value: string) => {
    if (!canChangeModel) {
      toast.info("已有消息的会话无法切换模型，请新建对话");
      return;
    }
    const ok = await setConversationModel(value as ModelId);
    if (!ok) {
      toast.error("切换模型失败");
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b px-4 py-3 md:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenSidebar}
        >
          <Menu className="size-5" />
          <span className="sr-only">打开侧边栏</span>
        </Button>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium">
            {conversation?.title ?? "新对话"}
          </h2>
        </div>

        {conversation && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="sm" className="gap-1.5" />
              }
            >
              {currentModel?.name ?? "选择模型"}
              <ChevronDown className="size-4 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={conversation.model}
                onValueChange={(value) => void handleModelChange(value)}
              >
                {models.map((model) => (
                  <DropdownMenuRadioItem key={model.id} value={model.id}>
                    <div>
                      <div>{model.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {model.description}
                      </div>
                    </div>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>

      {error && (
        <div className="border-b bg-destructive/10 px-4 py-2 text-sm text-destructive md:px-6">
          {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {!conversation || messages.length === 0 ? (
          <WelcomeScreen onSelectQuestion={handleSend} />
        ) : (
          <>
            <MessageList
              messages={messages}
              isStreaming={isStreaming}
              streamingPhase={streamingPhase}
              showReasoning={supportsReasoning}
              onRegenerate={regenerate}
            />
            <StreamingIndicator phase={streamingPhase} showReasoning={supportsReasoning} />
          </>
        )}
      </div>

      <ChatInput
        onSend={handleSend}
        onStop={stopGenerating}
        isStreaming={isStreaming}
      />
    </div>
  );
}
