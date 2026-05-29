"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Bot, User, Search, RefreshCw } from "lucide-react";
import api from "@/lib/api";
import { useAgentStore } from "@/store/agentStore";

interface Message {
  id: string;
  agent_id: string | null;
  role: string;
  content: string;
  session_id: string | null;
  tokens_used: number;
  created_at: string;
}

interface GroupedSession {
  session_id: string;
  agent_id: string | null;
  agent_name: string;
  messages: Message[];
  last_at: string;
}

export default function MessagesPage() {
  const { agents, fetchAgents } = useAgentStore();
  const [sessions, setSessions] = useState<GroupedSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      await fetchAgents();
      // Fetch messages for all agents
      const all: Message[] = [];
      const agentsSnap = useAgentStore.getState().agents;
      await Promise.all(
        agentsSnap.map(async (a) => {
          try {
            const { data } = await api.get(`/api/v1/agents/${a.id}/messages`, {
              params: { limit: 100 },
            });
            all.push(...data);
          } catch (_) {}
        })
      );

      // Group by session_id
      const map: Record<string, GroupedSession> = {};
      for (const m of all) {
        const key = m.session_id ?? `no-session-${m.agent_id}`;
        if (!map[key]) {
          const agent = agentsSnap.find((a) => a.id === m.agent_id);
          map[key] = {
            session_id: key,
            agent_id: m.agent_id,
            agent_name: agent?.name ?? "Unknown Agent",
            messages: [],
            last_at: m.created_at,
          };
        }
        map[key].messages.push(m);
        if (m.created_at > map[key].last_at) map[key].last_at = m.created_at;
      }

      const sorted = Object.values(map).sort(
        (a, b) => new Date(b.last_at).getTime() - new Date(a.last_at).getTime()
      );
      setSessions(sorted);
      if (sorted.length > 0 && !selected) setSelected(sorted[0].session_id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredSessions = sessions.filter(
    (s) =>
      s.agent_name.toLowerCase().includes(search.toLowerCase()) ||
      s.session_id.toLowerCase().includes(search.toLowerCase())
  );

  const activeSession = sessions.find((s) => s.session_id === selected);

  const fmtTime = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="animate-fade-up" style={{ height: "calc(100vh - 64px)", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1
            style={{
              fontSize: 28, fontWeight: 800, marginBottom: 4,
              background: "linear-gradient(135deg, var(--text-primary), var(--brand-primary))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
            }}
          >
            Messages
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            {sessions.length} conversation{sessions.length !== 1 ? "s" : ""} across all agents
          </p>
        </div>
        <button className="btn-ghost" onClick={load} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, padding: "8px 14px" }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {sessions.length === 0 && !loading ? (
        <div
          className="glass-card"
          style={{ padding: "80px 32px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}
        >
          <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(99,102,241,0.08)", border: "1px solid var(--bg-border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <MessageSquare size={32} color="var(--brand-primary)" />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 8 }}>No conversations yet</div>
            <div style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              Go to Agents, open an active agent, and click <strong>Chat</strong> to start.
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 16, flex: 1, minHeight: 0 }}>
          {/* Session list */}
          <div className="glass-card" style={{ width: 280, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0 }}>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--bg-border)" }}>
              <div style={{ position: "relative" }}>
                <Search size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-secondary)" }} />
                <input
                  className="input-base"
                  style={{ paddingLeft: 30, fontSize: 12, padding: "7px 7px 7px 30px" }}
                  placeholder="Search…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div style={{ overflowY: "auto", flex: 1 }}>
              {loading && (
                <div style={{ padding: 20, color: "var(--text-secondary)", fontSize: 13, textAlign: "center" }}>Loading…</div>
              )}
              {filteredSessions.map((s) => (
                <button
                  key={s.session_id}
                  onClick={() => setSelected(s.session_id)}
                  style={{
                    width: "100%", textAlign: "left", padding: "12px 14px",
                    borderBottom: "1px solid var(--bg-border)", cursor: "pointer",
                    background: selected === s.session_id ? "rgba(220, 38, 38, 0.08)" : "transparent",
                    borderLeft: selected === s.session_id ? "2px solid var(--brand-primary)" : "2px solid transparent",
                    transition: "all 0.15s",
                  }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text-primary)", marginBottom: 3 }}>{s.agent_name}</div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, fontFamily: "monospace" }}>
                  {s.session_id.slice(0, 16)}…
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-secondary)" }}>
                  <span>{s.messages.length} messages</span>
                  <span>{fmtTime(s.last_at)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Conversation view */}
        <div className="glass-card" style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {!activeSession ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)", fontSize: 14 }}>
              Select a conversation
            </div>
          ) : (
            <>
              {/* Conv header */}
              <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--bg-border)", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Bot size={16} color="white" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{activeSession.agent_name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)", fontFamily: "monospace" }}>{activeSession.session_id}</div>
                </div>
                <div style={{ marginLeft: "auto", fontSize: 12, color: "var(--text-secondary)" }}>
                  {activeSession.messages.reduce((t, m) => t + m.tokens_used, 0)} total tokens
                </div>
              </div>

              {/* Messages */}
              <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                {activeSession.messages.map((m) => (
                  <div key={m.id} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", gap: 8, alignItems: "flex-end" }}>
                    {m.role === "agent" && (
                      <div style={{ width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Bot size={12} color="white" />
                      </div>
                    )}
                    <div
                      style={{
                        maxWidth: "72%", padding: "9px 13px", fontSize: 13, lineHeight: 1.6,
                        borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                        background: m.role === "user" ? "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))" : "var(--bg-card)",
                        border: m.role === "agent" ? "1px solid var(--bg-border)" : "none",
                        color: m.role === "user" ? "#ffffff" : "var(--text-primary)", whiteSpace: "pre-wrap", wordBreak: "break-word",
                      }}
                    >
                      {m.content}
                      <div style={{ fontSize: 10, color: m.role === "user" ? "rgba(255,255,255,0.75)" : "var(--text-secondary)", marginTop: 4 }}>
                        {fmtTime(m.created_at)}{m.tokens_used > 0 ? ` · ${m.tokens_used} tokens` : ""}
                      </div>
                    </div>
                    {m.role === "user" && (
                      <div style={{ width: 26, height: 26, borderRadius: "50%", background: "var(--bg-card)", border: "1px solid var(--bg-border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <User size={12} color="var(--text-muted)" />
                      </div>
                    )}
                  </div>
                ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
