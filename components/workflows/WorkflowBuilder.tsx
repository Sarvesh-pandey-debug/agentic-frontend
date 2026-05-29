"use client";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Node,
  type Edge,
  BackgroundVariant,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Play, Save, Trash2, Plus, X, Zap, ArrowRight } from "lucide-react";
import { Workflow, useWorkflowStore } from "@/store/workflowStore";
import { useAgentStore, Agent } from "@/store/agentStore";

const nodeBase: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 12,
  fontSize: 13,
  fontWeight: 600,
  border: "1px solid var(--bg-border)",
  background: "var(--bg-surface)",
  color: "var(--text-primary)",
  minWidth: 160,
  textAlign: "center",
  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.05)",
};

// ─── Custom Node Components ───────────────────────────────────────────────────
import { Handle, Position } from "@xyflow/react";

function StartNode({ data }: { data: any }) {
  return (
    <div style={{ ...nodeBase, background: "rgba(6,182,212,0.15)", borderColor: "var(--status-active)", minWidth: 120 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
        <Zap size={14} color="var(--status-active)" />
        <span style={{ color: "var(--status-active)" }}>Start</span>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: "var(--status-active)" }} />
    </div>
  );
}

function EndNode({ data }: { data: any }) {
  return (
    <div style={{ ...nodeBase, background: "rgba(251,191,36,0.1)", borderColor: "var(--status-running)", minWidth: 120 }}>
      <Handle type="target" position={Position.Top} style={{ background: "var(--status-running)" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
        <ArrowRight size={14} color="var(--status-running)" />
        <span style={{ color: "var(--status-running)" }}>End</span>
      </div>
    </div>
  );
}

function AgentNode({ data, selected }: { data: any; selected: boolean }) {
  return (
    <div
      style={{
        ...nodeBase,
        borderColor: selected ? "var(--brand-primary)" : "var(--bg-border)",
        boxShadow: selected ? "0 0 0 2px var(--brand-glow)" : "0 4px 12px rgba(15, 23, 42, 0.05)",
        transition: "all 0.15s",
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: "var(--brand-primary)" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Bot size={14} color="white" />
        </div>
        <div style={{ textAlign: "left" }}>
          <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.2 }}>{data.agent_name ?? "Agent"}</div>
          {data.model && (
            <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 2 }}>{data.model}</div>
          )}
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: "var(--brand-primary)" }} />
    </div>
  );
}

const nodeTypes = { start: StartNode, end: EndNode, agent: AgentNode };

// ─── Create default graph ─────────────────────────────────────────────────────
const defaultNodes: Node[] = [
  { id: "start", type: "start", position: { x: 200, y: 50 }, data: { label: "Start" } },
  { id: "end",   type: "end",   position: { x: 200, y: 350 }, data: { label: "End" } },
];
const defaultEdges: Edge[] = [];

// ─── Main Component ───────────────────────────────────────────────────────────
interface Props {
  workflow: Workflow;
  onClose: () => void;
}

export default function WorkflowBuilder({ workflow, onClose }: Props) {
  const { updateWorkflow, triggerRun, getRunDetail } = useWorkflowStore();
  const { agents } = useAgentStore();

  const initNodes: Node[] =
    workflow.graph_definition.nodes.length > 0
      ? (workflow.graph_definition.nodes as Node[])
      : defaultNodes;

  const initEdges: Edge[] =
    workflow.graph_definition.edges.length > 0
      ? (workflow.graph_definition.edges as Edge[])
      : defaultEdges;

  const [nodes, setNodes, onNodesChange] = useNodesState(initNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initEdges);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  // Live run tracking
  const [activeRun, setActiveRun] = useState<any>(null);
  const [showRunPanel, setShowRunPanel] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  useEffect(() => () => stopPolling(), []);

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) => addEdge({ ...connection, id: `e-${Date.now()}` }, eds)),
    [setEdges]
  );

  const addAgentNode = (agent: Agent) => {
    const id = `agent-${agent.id}-${Date.now()}`;
    const newNode: Node = {
      id,
      type: "agent",
      position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 80 },
      data: { label: agent.name, agent_id: agent.id, agent_name: agent.name, model: agent.model },
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const deleteSelectedNodes = () => {
    setNodes((nds) => nds.filter((n) => !n.selected || n.id === "start" || n.id === "end"));
    setEdges((eds) => eds.filter((e) => {
      const selNodeIds = nodes.filter((n) => n.selected).map((n) => n.id);
      return !selNodeIds.includes(e.source) && !selNodeIds.includes(e.target);
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateWorkflow(workflow.id, {
        graph_definition: { nodes: nodes as any, edges: edges as any },
      });
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleRun = async () => {
    setRunning(true);
    setActiveRun(null);
    try {
      const run = await triggerRun(workflow.id, {});
      setActiveRun(run);
      setShowRunPanel(true);

      // Poll every 2.5s until terminal state
      pollRef.current = setInterval(async () => {
        try {
          const updated = await getRunDetail(workflow.id, run.id);
          setActiveRun(updated);
          if (updated.status === "completed" || updated.status === "failed") {
            stopPolling();
            setRunning(false);
          }
        } catch { stopPolling(); setRunning(false); }
      }, 2500);

    } catch (e: any) {
      console.error(e);
      setRunning(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(7,7,17,0.92)",
        backdropFilter: "blur(12px)",
        zIndex: 300,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Top bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 20px",
          borderBottom: "1px solid var(--bg-border)",
          background: "var(--bg-surface)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: 4 }}
            onClick={onClose}
          >
            <X size={18} />
          </button>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>{workflow.name}</div>
            <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Workflow Builder</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {savedMsg && (
            <span style={{ fontSize: 12, color: "var(--status-active)" }}>✓ Saved</span>
          )}
          {activeRun && (
            <span style={{
              fontSize: 12,
              color: activeRun.status === "completed" ? "var(--status-active)"
                : activeRun.status === "failed" ? "var(--status-error)"
                : "var(--status-running)",
            }}>
              {activeRun.status === "pending" && "⏳ Queued…"}
              {activeRun.status === "running" && "⚡ Executing agents…"}
              {activeRun.status === "completed" && `✅ Done · ${activeRun.total_tokens} tokens`}
              {activeRun.status === "failed" && `❌ ${activeRun.error_message?.slice(0, 60)}`}
            </span>
          )}
          <button
            className="btn-ghost"
            style={{ fontSize: 13, padding: "7px 14px", display: "flex", alignItems: "center", gap: 6 }}
            onClick={deleteSelectedNodes}
          >
            <Trash2 size={13} /> Delete Selected
          </button>
          <button
            className="btn-ghost"
            style={{ fontSize: 13, padding: "7px 14px", display: "flex", alignItems: "center", gap: 6 }}
            onClick={handleSave}
            disabled={saving}
            id="workflow-save-btn"
          >
            <Save size={13} /> {saving ? "Saving…" : "Save"}
          </button>
          <button
            className="btn-primary"
            style={{ fontSize: 13, padding: "7px 14px", display: "flex", alignItems: "center", gap: 6 }}
            onClick={handleRun}
            disabled={running}
            id="workflow-run-btn"
          >
            <Play size={13} /> {running ? "Running…" : "Run"}
          </button>
        </div>
      </div>

      {/* Builder body */}
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* Agent palette sidebar */}
        <div
          style={{
            width: 200,
            borderRight: "1px solid var(--bg-border)",
            background: "var(--bg-surface)",
            overflowY: "auto",
            flexShrink: 0,
          }}
        >
          <div style={{ padding: "14px 14px 8px", fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
            Agents — Drag to Canvas
          </div>
          {agents.length === 0 && (
            <div style={{ padding: "12px 14px", fontSize: 12, color: "var(--text-secondary)" }}>
              No agents yet. Create one first.
            </div>
          )}
          {agents.map((agent) => (
            <button
              key={agent.id}
              onClick={() => addAgentNode(agent)}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "10px 14px",
                background: "none",
                border: "none",
                borderBottom: "1px solid var(--bg-border)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 10,
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
              title={`Add ${agent.name} to canvas`}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: agent.status === "active"
                    ? "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))"
                    : "var(--bg-card)",
                  border: "1px solid var(--bg-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Bot size={14} color={agent.status === "active" ? "white" : "var(--text-secondary)"} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>{agent.name}</div>
                <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>{agent.model}</div>
              </div>
              <Plus size={12} style={{ marginLeft: "auto", color: "var(--text-secondary)", flexShrink: 0 }} />
            </button>
          ))}
        </div>

        {/* React Flow canvas */}
        <div style={{ flex: 1, position: "relative" }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            style={{ background: "var(--bg-base)" }}
            defaultEdgeOptions={{
              style: { stroke: "rgba(220, 38, 38, 0.5)", strokeWidth: 2 },
              animated: true,
            }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1}
              color="rgba(220, 38, 38, 0.15)"
            />
            <Controls
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--bg-border)",
                borderRadius: 10,
              }}
            />
            <MiniMap
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--bg-border)",
                borderRadius: 10,
              }}
              nodeColor="var(--brand-primary)"
            />
            <Panel position="bottom-center">
              <div style={{ fontSize: 11, color: "var(--text-secondary)", background: "var(--bg-surface)", padding: "4px 12px", borderRadius: 999, border: "1px solid var(--bg-border)" }}>
                Click agents in sidebar to add · Drag nodes to move · Connect handles to link
              </div>
            </Panel>
          </ReactFlow>
        </div>
      </div>

      {/* ── Live Run Panel ──────────────────────────────────────────────── */}
      {showRunPanel && activeRun && (
        <div style={{
          position: "absolute", bottom: 24, right: 24, width: 380, maxHeight: 480,
          background: "var(--bg-surface)", border: "1px solid var(--bg-border)",
          borderRadius: 16, boxShadow: "0 8px 40px rgba(15, 23, 42, 0.08)",
          display: "flex", flexDirection: "column", overflow: "hidden", zIndex: 400,
        }}>
          {/* Panel header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "12px 16px", borderBottom: "1px solid var(--bg-border)" }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>🚀 Workflow Execution</div>
            <button onClick={() => setShowRunPanel(false)}
              style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}>
              <X size={14} />
            </button>
          </div>

          {/* Status badge */}
          <div style={{ padding: "8px 16px", display: "flex", alignItems: "center", gap: 8,
            borderBottom: "1px solid var(--bg-border)" }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: activeRun.status === "completed" ? "var(--status-active)"
                : activeRun.status === "failed" ? "var(--status-error)"
                : "var(--status-running)",
            }} />
            <span style={{ fontSize: 12, fontWeight: 600, textTransform: "capitalize" }}>
              {activeRun.status}
            </span>
            {activeRun.total_tokens > 0 && (
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-secondary)" }}>
                {activeRun.total_tokens} tokens · ${activeRun.total_cost_usd.toFixed(6)}
              </span>
            )}
          </div>

          {/* Steps */}
          <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px", display: "flex",
            flexDirection: "column", gap: 12 }}>
            {activeRun.status === "pending" && (
              <div style={{ color: "var(--text-secondary)", fontSize: 13, textAlign: "center", paddingTop: 20 }}>
                Starting agents…
              </div>
            )}
            {activeRun.status === "running" && !activeRun.output_data?.steps && (
              <div style={{ color: "var(--text-secondary)", fontSize: 13, textAlign: "center", paddingTop: 20 }}>
                ⚡ Agents executing…
              </div>
            )}
            {(activeRun.output_data?.steps ?? []).map((step: any) => (
              <div key={step.step} style={{
                background: "rgba(220, 38, 38, 0.02)", border: "1px solid var(--bg-border)",
                borderRadius: 10, padding: 12,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: 6,
                    background: "linear-gradient(135deg,var(--brand-primary),var(--brand-secondary))",
                    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                  }}>
                    <Bot size={11} color="white" />
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 12 }}>Step {step.step}: {step.agent_name}</span>
                  <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--text-secondary)" }}>
                    {step.tokens_used} tok
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Input:</div>
                <div style={{ fontSize: 12, color: "var(--text-primary)", background: "var(--bg-hover)",
                  borderRadius: 6, padding: "6px 8px", maxHeight: 60, overflowY: "auto", marginBottom: 8 }}>
                  {step.input.slice(0, 200)}{step.input.length > 200 ? "…" : ""}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Output:</div>
                <div style={{ fontSize: 12, color: "var(--text-primary)", background: "rgba(220, 38, 38, 0.03)",
                  borderRadius: 6, padding: "6px 8px", maxHeight: 80, overflowY: "auto" }}>
                  {step.output.slice(0, 300)}{step.output.length > 300 ? "…" : ""}
                </div>
              </div>
            ))}
            {activeRun.status === "failed" && activeRun.error_message && (
              <div style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)",
                borderRadius: 10, padding: 12, fontSize: 12, color: "var(--status-error)" }}>
                {activeRun.error_message}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
