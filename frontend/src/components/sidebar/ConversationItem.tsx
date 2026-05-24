"use client";

import { MessageSquare, Trash2 } from "lucide-react";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chatStore";

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
}

export function ConversationItem({ conversation, isActive }: ConversationItemProps) {
  const [showDelete, setShowDelete] = useState(false);
  const selectConversation = useChatStore((s) => s.selectConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);
  const getModelInfo = useChatStore((s) => s.getModelInfo);

  const modelInfo = getModelInfo(conversation.model);

  return (
    <>
      <div
        className={cn(
          "group flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "hover:bg-sidebar-accent/60",
        )}
      >
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
          onClick={() => selectConversation(conversation.id)}
        >
          <MessageSquare className="mt-0.5 size-4 shrink-0 opacity-70" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{conversation.title}</span>
            <span className="mt-1 flex items-center gap-1.5">
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
                {modelInfo?.name ?? conversation.model}
              </Badge>
            </span>
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 opacity-0 group-hover:opacity-100"
          onClick={() => setShowDelete(true)}
        >
          <Trash2 className="size-3.5" />
          <span className="sr-only">删除</span>
        </Button>
      </div>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除此对话？</AlertDialogTitle>
            <AlertDialogDescription>
              将永久删除「{conversation.title}」及其全部消息，此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void deleteConversation(conversation.id)}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
