"use client";

import { useEffect } from "react";
import { useAgentStore } from "@/store/agentStore";
import AgentCard from "@/components/agents/AgentCard";
import CreateAgentModal from "@/components/agents/CreateAgentModal";
import { useState } from "react";
import { Plus, Bot, Search, Filter } from "lucide-react";

export default function AgentsPage() {
  const { agents, total, loading, error, fetchAgents } = useAgentStore();
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const filtered = agents.filter(
    (a) =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 32,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 800,
              marginBottom: 6,
              background: "linear-gradient(135deg, var(--text-primary), var(--brand-primary))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            AI Agents
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            {total} agent{total !== 1 ? "s" : ""} configured
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => setShowCreate(true)}
          style={{ display: "flex", alignItems: "center", gap: 8 }}
        >
          <Plus size={16} />
          New Agent
        </button>
      </div>

      {/* Search bar */}
      <div style={{ position: "relative", marginBottom: 24, maxWidth: 400 }}>
        <Search
          size={16}
          style={{
            position: "absolute",
            left: 14,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-secondary)",
          }}
        />
        <input
          className="input-base"
          style={{ paddingLeft: 40 }}
          placeholder="Search agents by name or role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="agent-search"
        />
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            background: "rgba(248,113,113,0.1)",
            border: "1px solid rgba(248,113,113,0.3)",
            borderRadius: 12,
            padding: "14px 18px",
            color: "var(--status-error)",
            marginBottom: 24,
            fontSize: 14,
          }}
        >
          ⚠ {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 16,
          }}
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="glass-card"
              style={{ height: 200, animation: "glowPulse 1.5s ease infinite" }}
            />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && (
        <div
          className="glass-card"
          style={{
            padding: "64px 32px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "rgba(99,102,241,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--bg-border)",
            }}
          >
            <Bot size={32} color="var(--brand-primary)" />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 8 }}>
              {search ? "No agents match your search" : "No agents yet"}
            </div>
            <div style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              {search
                ? "Try adjusting your search term"
                : "Create your first AI agent to get started"}
            </div>
          </div>
          {!search && (
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} style={{ marginRight: 8 }} />
              Create First Agent
            </button>
          )}
        </div>
      )}

      {/* Agent grid */}
      {!loading && filtered.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 16,
          }}
        >
          {filtered.map((agent, i) => (
            <AgentCard key={agent.id} agent={agent} index={i} />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && <CreateAgentModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
