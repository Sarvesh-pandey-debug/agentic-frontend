import { create } from "zustand";
import api from "@/lib/api";

export interface WorkflowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    label: string;
    agent_id?: string;
    agent_name?: string;
    model?: string;
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface GraphDefinition {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  graph_definition: GraphDefinition;
  status: "draft" | "active" | "archived";
  is_template: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkflowStep {
  step: number;
  agent_id: string;
  agent_name: string;
  input: string;
  output: string;
  tokens_used: number;
  cost_usd: number;
}

export interface WorkflowRun {
  id: string;
  workflow_id: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  input_data: object;
  output_data: {
    final_output?: string;
    steps?: WorkflowStep[];
    total_tokens?: number;
    total_cost_usd?: number;
    agents_executed?: number;
  };
  total_tokens: number;
  total_cost_usd: number;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

interface WorkflowStore {
  workflows: Workflow[];
  total: number;
  loading: boolean;
  error: string | null;

  fetchWorkflows: () => Promise<void>;
  createWorkflow: (payload: Partial<Workflow>) => Promise<Workflow>;
  updateWorkflow: (id: string, payload: Partial<Workflow>) => Promise<Workflow>;
  deleteWorkflow: (id: string) => Promise<void>;
  triggerRun: (id: string, inputData?: object) => Promise<WorkflowRun>;
  getRunDetail: (workflowId: string, runId: string) => Promise<WorkflowRun>;
  clearError: () => void;
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  workflows: [],
  total: 0,
  loading: false,
  error: null,

  fetchWorkflows: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get("/api/v1/workflows/", { params: { limit: 100 } });
      set({ workflows: data.items, total: data.total, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  createWorkflow: async (payload) => {
    const { data } = await api.post<Workflow>("/api/v1/workflows/", payload);
    set((s) => ({ workflows: [data, ...s.workflows], total: s.total + 1 }));
    return data;
  },

  updateWorkflow: async (id, payload) => {
    const { data } = await api.patch<Workflow>(`/api/v1/workflows/${id}`, payload);
    set((s) => ({
      workflows: s.workflows.map((w) => (w.id === id ? data : w)),
    }));
    return data;
  },

  deleteWorkflow: async (id) => {
    await api.delete(`/api/v1/workflows/${id}`);
    set((s) => ({
      workflows: s.workflows.filter((w) => w.id !== id),
      total: s.total - 1,
    }));
  },

  triggerRun: async (id, inputData = {}) => {
    const { data } = await api.post<WorkflowRun>(`/api/v1/workflows/${id}/runs`, {
      input_data: inputData,
    });
    return data;
  },

  getRunDetail: async (workflowId, runId) => {
    const { data } = await api.get<WorkflowRun>(
      `/api/v1/workflows/${workflowId}/runs/${runId}`
    );
    return data;
  },

  clearError: () => set({ error: null }),
}));
