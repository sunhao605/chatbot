export type ModelId = "deepseek-v4-pro" | "deepseek-v4-flash";

export type MessageRole = "user" | "assistant" | "system";

export type StreamingPhase = "idle" | "reasoning" | "content";

export interface Conversation {
  id: string;
  title: string;
  model: ModelId;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  reasoning_content?: string;
  created_at: string;
}

export interface ConversationDetail extends Conversation {
  messages: Message[];
}

export interface ModelInfo {
  id: ModelId;
  name: string;
  description: string;
  supports_reasoning: boolean;
}

export type SSEEvent =
  | { type: "reasoning"; content: string }
  | { type: "content"; content: string }
  | { type: "done"; message_id: string }
  | { type: "error"; message: string };

export const DEFAULT_MODEL: ModelId = "deepseek-v4-pro";

export const FALLBACK_MODELS: ModelInfo[] = [
  {
    id: "deepseek-v4-pro",
    name: "推理模型",
    description: "DeepSeek V4 Pro，展示思考过程",
    supports_reasoning: true,
  },
  {
    id: "deepseek-v4-flash",
    name: "对话模型",
    description: "DeepSeek V4 Flash，快速直接回答",
    supports_reasoning: false,
  },
];
