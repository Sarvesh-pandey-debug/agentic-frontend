import { create } from "zustand";
import api from "@/lib/api";

export interface Agent {
  id: string;
  name: string;
  role: string;
  description?: string;
  model: string;
  system_prompt: string;
  temperature: number;
  max_tokens: number;
  tools: string[];
  skills: object[];
  guardrails: object;
  memory_enabled: boolean;
  memory_config: object;
  schedule_enabled: boolean;
  schedule_cron?: string;
  channels: string[];
  channel_config: object;
  interaction_rules: object;
  status: "active" | "inactive" | "error";
  created_at: string;
  updated_at: string;
}

export type AgentCreate = Omit<Agent, "id" | "created_at" | "updated_at" | "status">;
export type AgentUpdate = Partial<AgentCreate> & { status?: string };

interface AgentStore {
  agents: Agent[];
  total: number;
  loading: boolean;
  error: string | null;

  fetchAgents: (skip?: number, limit?: number) => Promise<void>;
  createAgent: (payload: AgentCreate) => Promise<Agent>;
  updateAgent: (id: string, payload: AgentUpdate) => Promise<Agent>;
  deleteAgent: (id: string) => Promise<void>;
  setStatus: (id: string, status: string) => Promise<Agent>;
  clearError: () => void;
}

export const useAgentStore = create<AgentStore>((set, get) => ({
  agents: [],
  total: 0,
  loading: false,
  error: null,

  fetchAgents: async (skip = 0, limit = 50) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get("/api/v1/agents/", { params: { skip, limit } });
      set({ agents: data.items, total: data.total, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  createAgent: async (payload) => {
    const { data } = await api.post<Agent>("/api/v1/agents/", payload);
    set((s) => ({ agents: [data, ...s.agents], total: s.total + 1 }));
    return data;
  },

  updateAgent: async (id, payload) => {
    const { data } = await api.patch<Agent>(`/api/v1/agents/${id}`, payload);
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? data : a)),
    }));
    return data;
  },

  deleteAgent: async (id) => {
    set({ error: null });
    try {
      await api.delete(`/api/v1/agents/${id}`);
      set((s) => ({
        agents: s.agents.filter((a) => a.id !== id),
        total: s.total - 1,
      }));
    } catch (e: any) {
      set({ error: e.message || "Failed to delete agent" });
      throw e;
    }
  },

  setStatus: async (id, status) => {
    const { data } = await api.patch<Agent>(`/api/v1/agents/${id}/status`, null, {
      params: { new_status: status },
    });
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? data : a)),
    }));
    return data;
  },

  clearError: () => set({ error: null }),
}));
