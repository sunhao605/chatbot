"use client";

import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EXAMPLE_QUESTIONS } from "@/lib/mock-data";

interface WelcomeScreenProps {
  onSelectQuestion: (question: string) => void;
}

export function WelcomeScreen({ onSelectQuestion }: WelcomeScreenProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
        <Sparkles className="size-7 text-primary" />
      </div>
      <h2 className="mb-2 text-2xl font-semibold">有什么可以帮你的？</h2>
      <p className="mb-8 max-w-md text-center text-muted-foreground">
        选择下方示例问题开始对话，或在输入框中输入你的问题。
      </p>
      <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
        {EXAMPLE_QUESTIONS.map((question) => (
          <Button
            key={question}
            variant="outline"
            className="h-auto min-h-14 justify-start whitespace-normal px-4 py-3 text-left"
            onClick={() => onSelectQuestion(question)}
          >
            {question}
          </Button>
        ))}
      </div>
    </div>
  );
}
