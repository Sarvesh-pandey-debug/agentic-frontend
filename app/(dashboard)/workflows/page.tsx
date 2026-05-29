"use client";

import { useEffect, useState } from "react";
import { Plus, Play, Trash2, GitBranch, Clock, Edit3, X } from "lucide-react";
import { useWorkflowStore, Workflow } from "@/store/workflowStore";
import { useAgentStore } from "@/store/agentStore";
import dynamic from "next/dynamic";

// Dynamically import builder (React Flow requires browser APIs)
const WorkflowBuilder = dynamic(
  () => import("@/components/workflows/WorkflowBuilder"),
  { ssr: false }
);

// ─── Create Workflow Modal ─────────────────────────────────────────────────────
function CreateWorkflowModal({ onClose }: { onClose: () => void }) {
  const { createWorkflow } = useWorkflowStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Name is required"); return; }
    setSaving(true);
    try {
      await createWorkflow({
        name: name.trim(),
        description: description.trim() || undefined,
        graph_definition: { nodes: [], edges: [] },
        status: "draft",
        is_template: false,
      });
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(7,7,17,0.8)", backdropFilter: "blur(8px)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="glass-card animate-fade-up" style={{ width: "100%", maxWidth: 480 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px", borderBottom: "1px solid var(--bg-border)" }}>
          <h2 style={{ fontWeight: 700, fontSize: 17 }}>New Workflow</h2>
          <button className="btn-ghost" style={{ padding: 7 }} onClick={onClose}><X size={15} /></button>
        </div>
        <form onSubmit={handleCreate} style={{ padding: 22, display: "flex", flexDirection: "column", gap: 16 }}>
          {error && (
            <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 8, padding: "10px 14px", color: "var(--status-error)", fontSize: 13 }}>
              {error}
            </div>
          )}
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Workflow Name *</label>
            <input id="workflow-name" className="input-base" placeholder="e.g. Customer Support Pipeline" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Description</label>
            <input id="workflow-description" className="input-base" placeholder="What does this workflow do?" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving} id="workflow-create-btn">
              {saving ? "Creating…" : "Create & Open Builder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Workflow Card ─────────────────────────────────────────────────────────────
function WorkflowCard({
  workflow,
  onOpen,
  onRun,
  onDelete,
}: {
  workflow: Workflow;
  onOpen: () => void;
  onRun: () => void;
  onDelete: () => void;
}) {
  const nodeCount = workflow.graph_definition.nodes.filter((n) => n.type === "agent").length;
  const edgeCount = workflow.graph_definition.edges.length;

  const statusColor = {
    draft:    "var(--text-muted)",
    active:   "var(--status-active)",
    archived: "var(--status-inactive)",
  }[workflow.status] ?? "var(--text-muted)";

  const statusBg = {
    draft:    "rgba(107,114,128,0.1)",
    active:   "rgba(34,211,238,0.1)",
    archived: "rgba(107,114,128,0.1)",
  }[workflow.status] ?? "rgba(107,114,128,0.1)";

  return (
    <div
      className="glass-card"
      style={{ padding: 20, transition: "all 0.2s", cursor: "default" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(99,102,241,0.4)"; (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--bg-border)"; (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GitBranch size={18} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>{workflow.name}</div>
            {workflow.description && (
              <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>{workflow.description}</div>
            )}
          </div>
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: statusBg, color: statusColor, border: `1px solid ${statusColor}33`, textTransform: "capitalize" }}>
          {workflow.status}
        </span>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>{nodeCount}</span> agents
        </div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>{edgeCount}</span> connections
        </div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: "auto", display: "flex", alignItems: "center", gap: 4 }}>
          <Clock size={10} />
          {new Date(workflow.updated_at).toLocaleDateString()}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, borderTop: "1px solid var(--bg-border)", paddingTop: 14 }}>
        <button className="btn-primary" style={{ flex: 1, fontSize: 13, padding: "8px 12px", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }} onClick={onOpen} id={`workflow-open-${workflow.id}`}>
          <Edit3 size={12} /> Open Builder
        </button>
        <button className="btn-ghost" style={{ padding: "8px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }} onClick={onRun} id={`workflow-run-${workflow.id}`} title="Trigger run">
          <Play size={12} /> Run
        </button>
        <button className="btn-ghost" style={{ padding: "8px 12px", color: "var(--status-error)", borderColor: "rgba(248,113,113,0.3)" }} onClick={onDelete} id={`workflow-delete-${workflow.id}`} title="Delete">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function WorkflowsPage() {
  const { workflows, total, loading, error, fetchWorkflows, deleteWorkflow, triggerRun } = useWorkflowStore();
  const { fetchAgents } = useAgentStore();
  const [showCreate, setShowCreate] = useState(false);
  const [openWorkflow, setOpenWorkflow] = useState<Workflow | null>(null);
  const [runMsg, setRunMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkflows();
    fetchAgents();
  }, [fetchWorkflows, fetchAgents]);

  const handleRun = async (w: Workflow) => {
    try {
      const run = await triggerRun(w.id, {});
      setRunMsg(`✅ "${w.name}" triggered — run ID: ${run.id}`);
    } catch (e: any) {
      setRunMsg(`❌ ${e.message}`);
    }
    setTimeout(() => setRunMsg(null), 5000);
  };

  const handleDelete = async (w: Workflow) => {
    if (!confirm(`Delete workflow "${w.name}"?`)) return;
    await deleteWorkflow(w.id);
  };

  return (
    <>
      <div className="animate-fade-up">
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 6, background: "linear-gradient(135deg, var(--text-primary), var(--brand-primary))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              Workflows
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              {total} workflow{total !== 1 ? "s" : ""} — build multi-agent pipelines visually
            </p>
          </div>
          <button className="btn-primary" onClick={() => setShowCreate(true)} style={{ display: "flex", alignItems: "center", gap: 8 }} id="create-workflow-btn">
            <Plus size={16} /> New Workflow
          </button>
        </div>

        {/* Run message toast */}
        {runMsg && (
          <div style={{ background: runMsg.startsWith("✅") ? "rgba(34,211,238,0.1)" : "rgba(248,113,113,0.1)", border: `1px solid ${runMsg.startsWith("✅") ? "rgba(34,211,238,0.3)" : "rgba(248,113,113,0.3)"}`, borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: runMsg.startsWith("✅") ? "var(--status-active)" : "var(--status-error)" }}>
            {runMsg}
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: "var(--status-error)" }}>
            ⚠ {error}
          </div>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card" style={{ height: 180, animation: "glowPulse 1.5s ease infinite" }} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && workflows.length === 0 && (
          <div className="glass-card" style={{ padding: "80px 32px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(99,102,241,0.08)", border: "1px solid var(--bg-border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <GitBranch size={32} color="var(--brand-primary)" />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 8 }}>No workflows yet</div>
              <div style={{ color: "var(--text-secondary)", fontSize: 14 }}>
                Create a workflow and connect agents into a pipeline using the visual builder
              </div>
            </div>
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} style={{ marginRight: 8 }} /> Create First Workflow
            </button>
          </div>
        )}

        {/* Workflow grid */}
        {!loading && workflows.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {workflows.map((w) => (
              <WorkflowCard
                key={w.id}
                workflow={w}
                onOpen={() => setOpenWorkflow(w)}
                onRun={() => handleRun(w)}
                onDelete={() => handleDelete(w)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreate && <CreateWorkflowModal onClose={() => { setShowCreate(false); fetchWorkflows(); }} />}
      {openWorkflow && (
        <WorkflowBuilder
          workflow={openWorkflow}
          onClose={() => { setOpenWorkflow(null); fetchWorkflows(); }}
        />
      )}
    </>
  );
}
