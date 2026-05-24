import type {
  Conversation,
  ConversationDetail,
  ModelId,
  ModelInfo,
  SSEEvent,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export interface HealthResponse {
  status: string;
  service: string;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/health`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Health check failed: HTTP ${response.status}`);
  }
  return response.json();
}

export async function fetchModels(): Promise<ModelInfo[]> {
  const response = await fetch(`${API_URL}/api/models`, { cache: "no-store" });
  if (!response.ok) throw new Error("加载模型列表失败");
  const data = await response.json();
  return data.models;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const response = await fetch(`${API_URL}/api/conversations`, { cache: "no-store" });
  if (!response.ok) throw new Error("加载会话列表失败");
  const data = await response.json();
  return data.conversations;
}

export async function createConversationApi(
  title = "新对话",
  model: ModelId = "deepseek-v4-pro",
): Promise<Conversation> {
  const response = await fetch(`${API_URL}/api/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, model }),
  });
  if (!response.ok) throw new Error("创建会话失败");
  return response.json();
}

export async function fetchConversationDetail(id: string): Promise<ConversationDetail> {
  const response = await fetch(`${API_URL}/api/conversations/${id}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("加载会话失败");
  return response.json();
}

export async function updateConversationApi(
  id: string,
  data: { title?: string; model?: ModelId },
): Promise<Conversation> {
  const response = await fetch(`${API_URL}/api/conversations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("更新会话失败");
  return response.json();
}

export async function deleteConversationApi(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/conversations/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("删除会话失败");
}

export async function* streamChat(
  conversationId: string,
  message: string,
  options?: { regenerate?: boolean; model?: ModelId; signal?: AbortSignal },
): AsyncGenerator<SSEEvent> {
  const response = await fetch(`${API_URL}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversation_id: conversationId,
      message,
      regenerate: options?.regenerate ?? false,
      model: options?.model,
    }),
    signal: options?.signal,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const event = JSON.parse(line.slice(6)) as SSEEvent;
      yield event;
    }
  }
}

export { API_URL };
