import { create } from "zustand";
import api from "@/lib/api";

export interface ChatMessage {
  id: string;
  role: "user" | "agent";
  content: string;
  tokens_used?: number;
  timestamp: string;
}

interface ChatStore {
  sessions: Record<string, ChatMessage[]>; // key: `${agentId}:${sessionId}`
  sessionIds: Record<string, string>;      // key: agentId → current sessionId
  loading: Record<string, boolean>;
  error: Record<string, string | null>;

  sendMessage: (agentId: string, message: string) => Promise<void>;
  loadHistory: (agentId: string, sessionId: string) => Promise<void>;
  newSession: (agentId: string) => void;
  clearError: (agentId: string) => void;
  getMessages: (agentId: string) => ChatMessage[];
  getCurrentSessionId: (agentId: string) => string | undefined;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  sessions: {},
  sessionIds: {},
  loading: {},
  error: {},

  getMessages: (agentId) => {
    const sid = get().sessionIds[agentId];
    if (!sid) return [];
    return get().sessions[`${agentId}:${sid}`] ?? [];
  },

  getCurrentSessionId: (agentId) => get().sessionIds[agentId],

  sendMessage: async (agentId, message) => {
    const state = get();
    const sessionId = state.sessionIds[agentId];
    const key = sessionId ? `${agentId}:${sessionId}` : null;

    // Optimistically add user message
    const userMsg: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    };

    set((s) => {
      const existingKey = key ?? `${agentId}:pending`;
      return {
        sessions: {
          ...s.sessions,
          [existingKey]: [...(s.sessions[existingKey] ?? []), userMsg],
        },
        loading: { ...s.loading, [agentId]: true },
        error: { ...s.error, [agentId]: null },
      };
    });

    try {
      const { data } = await api.post(`/api/v1/agents/${agentId}/run`, {
        message,
        session_id: sessionId ?? undefined,
      });

      const newSid: string = data.session_id;
      const newKey = `${agentId}:${newSid}`;

      const agentMsg: ChatMessage = {
        id: data.agent_message_id,
        role: "agent",
        content: data.content,
        tokens_used: data.tokens_used,
        timestamp: new Date().toISOString(),
      };

      set((s) => {
        // If session changed (first message), move pending messages
        const pendingKey = `${agentId}:pending`;
        const existingMsgs = s.sessions[key ?? pendingKey] ?? [];
        // Update the user message id
        const updatedMsgs = existingMsgs.map((m) =>
          m.id === userMsg.id ? { ...m, id: data.user_message_id } : m
        );

        const sessions = { ...s.sessions };
        if (key && key !== newKey) {
          delete sessions[key];
        } else if (!key) {
          delete sessions[pendingKey];
        }
        sessions[newKey] = [...updatedMsgs, agentMsg];

        return {
          sessions,
          sessionIds: { ...s.sessionIds, [agentId]: newSid },
          loading: { ...s.loading, [agentId]: false },
        };
      });
    } catch (e: any) {
      set((s) => ({
        loading: { ...s.loading, [agentId]: false },
        error: { ...s.error, [agentId]: e.message },
      }));
    }
  },

  loadHistory: async (agentId, sessionId) => {
    try {
      const { data } = await api.get(`/api/v1/agents/${agentId}/messages`, {
        params: { session_id: sessionId },
      });
      const msgs: ChatMessage[] = data.map((m: any) => ({
        id: m.id,
        role: m.role === "user" ? "user" : "agent",
        content: m.content,
        tokens_used: m.tokens_used,
        timestamp: m.created_at,
      }));
      set((s) => ({
        sessions: { ...s.sessions, [`${agentId}:${sessionId}`]: msgs },
        sessionIds: { ...s.sessionIds, [agentId]: sessionId },
      }));
    } catch (_) {}
  },

  newSession: (agentId) => {
    set((s) => {
      const sid = s.sessionIds[agentId];
      const sessions = { ...s.sessions };
      if (sid) delete sessions[`${agentId}:${sid}`];
      const sessionIds = { ...s.sessionIds };
      delete sessionIds[agentId];
      return { sessions, sessionIds };
    });
  },

  clearError: (agentId) =>
    set((s) => ({ error: { ...s.error, [agentId]: null } })),
}));
