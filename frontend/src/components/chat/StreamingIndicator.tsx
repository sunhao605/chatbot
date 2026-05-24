"use client";

import { Loader2 } from "lucide-react";

import type { StreamingPhase } from "@/lib/types";

interface StreamingIndicatorProps {
  phase: StreamingPhase;
  showReasoning?: boolean;
}

export function StreamingIndicator({ phase, showReasoning = false }: StreamingIndicatorProps) {
  if (phase === "idle") return null;
  if (phase === "reasoning" && !showReasoning) return null;

  return (
    <div className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground md:px-8">
      <Loader2 className="size-4 animate-spin" />
      <span>{phase === "reasoning" ? "正在思考..." : "正在回答..."}</span>
    </div>
  );
}
