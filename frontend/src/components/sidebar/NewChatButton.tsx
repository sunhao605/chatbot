"use client";

import { ChevronDown, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DEFAULT_MODEL } from "@/lib/types";
import { useChatStore } from "@/store/chatStore";

export function NewChatButton() {
  const createConversation = useChatStore((s) => s.createConversation);
  const models = useChatStore((s) => s.models);
  const defaultModel = models.find((m) => m.id === DEFAULT_MODEL) ?? models[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button className="w-full justify-start gap-2" />}
      >
        <Plus className="size-4" />
        新建对话
        <ChevronDown className="ml-auto size-4 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuRadioGroup
          defaultValue={defaultModel?.id}
          onValueChange={(value) => void createConversation(value as typeof DEFAULT_MODEL)}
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
  );
}
