"use client";

import { ChevronDown, Brain } from "lucide-react";
import { useState } from "react";

import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { cn } from "@/lib/utils";

interface ReasoningBlockProps {
  content: string;
  isStreaming?: boolean;
  defaultOpen?: boolean;
}

export function ReasoningBlock({
  content,
  isStreaming = false,
  defaultOpen,
}: ReasoningBlockProps) {
  const [open, setOpen] = useState(defaultOpen ?? isStreaming);

  if (!content && !isStreaming) return null;

  const expanded = isStreaming ? true : open;

  return (
    <div className="mb-4 overflow-hidden rounded-lg border border-border/60 bg-muted/40">
      <button
        type="button"
        onClick={() => !isStreaming && setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-muted-foreground",
          !isStreaming && "hover:bg-muted/60",
        )}
      >
        <Brain className="size-4 shrink-0" />
        <span>{isStreaming ? "思考中..." : "思考过程"}</span>
        {!isStreaming && (
          <ChevronDown
            className={cn(
              "ml-auto size-4 transition-transform",
              expanded && "rotate-180",
            )}
          />
        )}
      </button>
      {expanded && (
        <div className="border-t border-border/60 px-4 py-3">
          <div className="border-l-2 border-muted-foreground/30 pl-4 text-sm text-muted-foreground">
            {content ? (
              <MarkdownContent content={content} />
            ) : (
              <span className="animate-pulse">正在分析...</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
