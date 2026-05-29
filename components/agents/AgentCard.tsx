"use client";

import { Agent, useAgentStore } from "@/store/agentStore";
import { Bot, Trash2, ToggleLeft, ToggleRight, Cpu, Wrench, Calendar, MessageSquare } from "lucide-react";
import { useState } from "react";
import ChatModal from "@/components/agents/ChatModal";

interface Props {
  agent: Agent;
  index: number;
}

export default function AgentCard({ agent, index }: Props) {
  const { deleteAgent, setStatus } = useAgentStore();
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Delete agent "${agent.name}"?`)) return;
    setDeleting(true);
    try {
      await deleteAgent(agent.id);
    } catch (err: any) {
      alert(err.message || "Failed to delete agent");
    } finally {
      setDeleting(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    try {
      await setStatus(agent.id, agent.status === "active" ? "inactive" : "active");
    } finally {
      setToggling(false);
    }
  };

  const statusBadge = {
    active:   "badge badge-active",
    inactive: "badge badge-inactive",
    error:    "badge badge-error",
  }[agent.status] ?? "badge badge-inactive";

  const statusDot = {
    active:   "var(--status-active)",
    inactive: "var(--status-inactive)",
    error:    "var(--status-error)",
  }[agent.status];

  return (
    <>
      <div
        className="glass-card"
        style={{
          padding: 20,
          cursor: "default",
          transition: "all 0.25s ease",
          animation: `fadeUp 0.4s ease ${index * 60}ms both`,
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(99,102,241,0.4)";
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLDivElement).style.borderColor = "var(--bg-border)";
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        }}
      >
        {/* Top row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Avatar */}
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Bot size={20} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)", marginBottom: 2 }}>
                {agent.name}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{agent.role}</div>
            </div>
          </div>

          {/* Status badge */}
          <span className={statusBadge}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: statusDot,
                display: "inline-block",
              }}
            />
            {agent.status}
          </span>
        </div>

        {/* Description */}
        {agent.description && (
          <p
            style={{
              fontSize: 13,
              color: "var(--text-secondary)",
              marginBottom: 14,
              lineHeight: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {agent.description}
          </p>
        )}

        {/* Meta chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          <Chip icon={<Cpu size={11} />} label={agent.model} />
          {agent.tools.length > 0 && (
            <Chip icon={<Wrench size={11} />} label={`${agent.tools.length} tool${agent.tools.length > 1 ? "s" : ""}`} />
          )}
          {agent.channels.length > 0 && (
            <Chip icon={<span style={{ fontSize: 11 }}>📡</span>} label={agent.channels.join(", ")} />
          )}
          {agent.schedule_enabled && (
            <Chip icon={<Calendar size={11} />} label={agent.schedule_cron ?? "scheduled"} />
          )}
        </div>

        {/* Actions */}
        <div
          style={{
            display: "flex",
            gap: 8,
            borderTop: "1px solid var(--bg-border)",
            paddingTop: 14,
          }}
        >
          {/* Chat button */}
          <button
            className="btn-primary"
            style={{
              flex: 1,
              fontSize: 13,
              padding: "8px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              opacity: agent.status !== "active" ? 0.5 : 1,
              cursor: agent.status !== "active" ? "not-allowed" : "pointer",
            }}
            onClick={() => agent.status === "active" && setShowChat(true)}
            disabled={agent.status !== "active"}
            id={`agent-chat-${agent.id}`}
            title={agent.status !== "active" ? "Activate agent to chat" : "Chat with agent"}
          >
            <MessageSquare size={13} /> Chat
          </button>

          {/* Toggle button */}
          <button
            className="btn-ghost"
            style={{ flex: 1, fontSize: 13, padding: "8px 12px" }}
            onClick={handleToggle}
            disabled={toggling}
            id={`agent-toggle-${agent.id}`}
          >
            {agent.status === "active" ? (
              <><ToggleRight size={14} style={{ marginRight: 6, verticalAlign: "middle", color: "var(--status-active)" }} />Deactivate</>
            ) : (
              <><ToggleLeft size={14} style={{ marginRight: 6, verticalAlign: "middle" }} />Activate</>
            )}
          </button>

          {/* Delete button */}
          <button
            className="btn-ghost"
            style={{ padding: "8px 12px", color: "var(--status-error)", borderColor: "rgba(248,113,113,0.3)" }}
            onClick={handleDelete}
            disabled={deleting}
            id={`agent-delete-${agent.id}`}
            title="Delete agent"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Chat modal rendered outside card */}
      {showChat && <ChatModal agent={agent} onClose={() => setShowChat(false)} />}
    </>
  );
}

function Chip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        background: "var(--bg-card)",
        border: "1px solid var(--bg-border)",
        borderRadius: 999,
        padding: "3px 10px",
        fontSize: 11,
        color: "var(--text-secondary)",
      }}
    >
      {icon}
      {label}
    </span>
  );
}
