import { create } from "zustand";

import {
  createConversationApi,
  deleteConversationApi,
  fetchConversationDetail,
  fetchConversations,
  fetchModels,
  updateConversationApi,
} from "@/lib/api";
import {
  DEFAULT_MODEL,
  FALLBACK_MODELS,
  type Conversation,
  type Message,
  type ModelId,
  type ModelInfo,
  type StreamingPhase,
} from "@/lib/types";

interface ChatStore {
  conversations: Conversation[];
  messagesByConversation: Record<string, Message[]>;
  models: ModelInfo[];
  currentConversationId: string | null;
  isStreaming: boolean;
  streamingPhase: StreamingPhase;
  error: string | null;
  sidebarOpen: boolean;
  isLoading: boolean;

  setSidebarOpen: (open: boolean) => void;
  setError: (error: string | null) => void;
  setStreamingPhase: (phase: StreamingPhase) => void;
  setIsStreaming: (streaming: boolean) => void;

  loadInitialData: () => Promise<void>;
  createConversation: (model?: ModelId) => Promise<string>;
  selectConversation: (id: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  getCurrentMessages: () => Message[];
  getCurrentConversation: () => Conversation | null;
  setConversationModel: (model: ModelId) => Promise<boolean>;
  getModelInfo: (modelId: ModelId) => ModelInfo | undefined;

  appendMessage: (message: Message) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  updateMessage: (
    messageId: string,
    updater: (message: Message) => Message,
  ) => void;
  updateConversationTitle: (conversationId: string, title: string) => void;
  touchConversation: (conversationId: string) => void;
  removeLastAssistantMessage: () => void;
  refreshConversations: () => Promise<void>;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  conversations: [],
  messagesByConversation: {},
  models: FALLBACK_MODELS,
  currentConversationId: null,
  isStreaming: false,
  streamingPhase: "idle",
  error: null,
  sidebarOpen: false,
  isLoading: true,

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setError: (error) => set({ error }),
  setStreamingPhase: (phase) => set({ streamingPhase: phase }),
  setIsStreaming: (streaming) => set({ isStreaming: streaming }),

  loadInitialData: async () => {
    set({ isLoading: true });
    try {
      const [models, conversations] = await Promise.all([
        fetchModels().catch(() => FALLBACK_MODELS),
        fetchConversations(),
      ]);
      set({ models, conversations, isLoading: false });
      if (conversations.length > 0 && !get().currentConversationId) {
        await get().selectConversation(conversations[0].id);
      }
    } catch {
      set({ isLoading: false });
    }
  },

  refreshConversations: async () => {
    const conversations = await fetchConversations();
    set({ conversations });
  },

  createConversation: async (model = DEFAULT_MODEL) => {
    const conversation = await createConversationApi("新对话", model);
    set((state) => ({
      conversations: [conversation, ...state.conversations],
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversation.id]: [],
      },
      currentConversationId: conversation.id,
      sidebarOpen: false,
      error: null,
    }));
    return conversation.id;
  },

  selectConversation: async (id) => {
    set({ currentConversationId: id, sidebarOpen: false, error: null });
    if (get().messagesByConversation[id]) return;

    const detail = await fetchConversationDetail(id);
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [id]: detail.messages.map((m) => ({
          ...m,
          conversation_id: id,
        })),
      },
    }));
  },

  deleteConversation: async (id) => {
    await deleteConversationApi(id);
    set((state) => {
      const conversations = state.conversations.filter((c) => c.id !== id);
      const messagesByConversation = { ...state.messagesByConversation };
      delete messagesByConversation[id];
      const currentConversationId =
        state.currentConversationId === id
          ? (conversations[0]?.id ?? null)
          : state.currentConversationId;

      return { conversations, messagesByConversation, currentConversationId };
    });
  },

  getCurrentMessages: () => {
    const { currentConversationId, messagesByConversation } = get();
    if (!currentConversationId) return [];
    return messagesByConversation[currentConversationId] ?? [];
  },

  getCurrentConversation: () => {
    const { currentConversationId, conversations } = get();
    return conversations.find((c) => c.id === currentConversationId) ?? null;
  },

  getModelInfo: (modelId) => get().models.find((m) => m.id === modelId),

  setConversationModel: async (model) => {
    const { currentConversationId } = get();
    if (!currentConversationId) return false;

    const messages = get().messagesByConversation[currentConversationId] ?? [];
    if (messages.length > 0) return false;

    const updated = await updateConversationApi(currentConversationId, { model });
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === currentConversationId ? updated : c,
      ),
    }));
    return true;
  },

  appendMessage: (message) =>
    set((state) => {
      const existing = state.messagesByConversation[message.conversation_id] ?? [];
      return {
        messagesByConversation: {
          ...state.messagesByConversation,
          [message.conversation_id]: [...existing, message],
        },
      };
    }),

  setMessages: (conversationId, messages) =>
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: messages,
      },
    })),

  updateMessage: (messageId, updater) =>
    set((state) => {
      const { currentConversationId } = state;
      if (!currentConversationId) return state;

      const messages = state.messagesByConversation[currentConversationId] ?? [];
      return {
        messagesByConversation: {
          ...state.messagesByConversation,
          [currentConversationId]: messages.map((m) =>
            m.id === messageId ? updater(m) : m,
          ),
        },
      };
    }),

  updateConversationTitle: (conversationId, title) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, title } : c,
      ),
    })),

  touchConversation: (conversationId) =>
    set((state) => ({
      conversations: state.conversations
        .map((c) =>
          c.id === conversationId
            ? { ...c, updated_at: new Date().toISOString() }
            : c,
        )
        .sort(
          (a, b) =>
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
        ),
    })),

  removeLastAssistantMessage: () =>
    set((state) => {
      const { currentConversationId } = state;
      if (!currentConversationId) return state;

      const messages = [...(state.messagesByConversation[currentConversationId] ?? [])];
      const lastIndex = messages.findLastIndex((m) => m.role === "assistant");
      if (lastIndex === -1) return state;

      messages.splice(lastIndex, 1);
      return {
        messagesByConversation: {
          ...state.messagesByConversation,
          [currentConversationId]: messages,
        },
      };
    }),
}));
