"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import api from "@/lib/api";
import {
  Activity, Bot, GitBranch, MessageSquare, Zap, DollarSign,
  TrendingUp, Clock, RefreshCw, CheckCircle, XCircle, Loader,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AgentStats   { total: number; active: number; inactive: number; error: number; }
interface MessageStats { total: number; last_24h: number; }
interface WorkflowStats{ total: number; draft: number; active: number; archived: number; }
interface RunStats     { total: number; pending: number; running: number; completed: number; failed: number; }
interface TokenStats   { total_used: number; estimated_cost_usd: number; }
interface PlatformStats {
  agents: AgentStats; messages: MessageStats; workflows: WorkflowStats;
  runs: RunStats; tokens: TokenStats; generated_at: string;
}
interface RecentMsg {
  id: string; agent_id: string; role: string; content: string;
  channel: string; session_id: string; tokens_used: number; created_at: string;
}
interface RecentRun {
  id: string; workflow_id: string; status: string; total_tokens: number;
  total_cost_usd: number; error_message?: string; started_at?: string;
  completed_at?: string; created_at: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtTime = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
const fmtNum = (n: number) =>
  n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

const STATUS_COLOR: Record<string, string> = {
  completed: "var(--status-active)", failed: "var(--status-error)",
  running: "var(--status-running)", pending: "var(--text-secondary)",
  active: "var(--status-active)", inactive: "var(--status-inactive)",
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  icon: Icon, label, value, sub, color = "var(--brand-primary)", delay = 0,
}: { icon: any; label: string; value: string | number; sub?: string; color?: string; delay?: number }) {
  return (
    <div
      className="glass-card animate-fade-up"
      style={{ padding: "20px 22px", display: "flex", alignItems: "center", gap: 16, animationDelay: `${delay}ms` }}
    >
      <div style={{
        width: 46, height: 46, borderRadius: 12, flexShrink: 0,
        background: `${color}18`, border: `1px solid ${color}30`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={20} color={color} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
          {label}
        </div>
        <div style={{ fontSize: 26, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1 }}>
          {value}
        </div>
        {sub && <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 3 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ─── Mini bar (agent breakdown) ───────────────────────────────────────────────
function MiniBar({ active, inactive, error, total }: { active: number; inactive: number; error: number; total: number }) {
  if (!total) return null;
  return (
    <div style={{ height: 6, borderRadius: 999, overflow: "hidden", background: "var(--bg-border)", display: "flex", marginTop: 8 }}>
      <div style={{ width: `${(active / total) * 100}%`, background: "var(--status-active)", transition: "width 0.6s" }} />
      <div style={{ width: `${(inactive / total) * 100}%`, background: "var(--status-inactive)" }} />
      <div style={{ width: `${(error / total) * 100}%`, background: "var(--status-error)" }} />
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function MonitorPage() {
  const [stats, setStats]   = useState<PlatformStats | null>(null);
  const [msgs,  setMsgs]    = useState<RecentMsg[]>([]);
  const [runs,  setRuns]    = useState<RecentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,  setError]  = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const [sRes, mRes, rRes] = await Promise.all([
        api.get("/api/v1/monitor/stats"),
        api.get("/api/v1/monitor/recent-messages", { params: { limit: 12 } }),
        api.get("/api/v1/monitor/recent-runs",     { params: { limit: 8  } }),
      ]);
      setStats(sRes.data);
      setMsgs(mRes.data);
      setRuns(rRes.data);
      setError(null);
      setLastRefresh(new Date());
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    timerRef.current = setInterval(load, 30_000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [load]);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", gap: 12, color: "var(--text-secondary)" }}>
        <Loader size={20} style={{ animation: "spin 1s linear infinite" }} />
        Loading monitor data…
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: 32, textAlign: "center", color: "var(--status-error)" }}>
        ⚠ Failed to load: {error}
        <br /><button className="btn-ghost" style={{ marginTop: 16 }} onClick={load}>Retry</button>
      </div>
    );
  }

  const s = stats!;

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{
            fontSize: 28, fontWeight: 800, marginBottom: 4,
            background: "linear-gradient(135deg, var(--text-primary), var(--brand-primary))",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          }}>Live Monitor</h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Last updated: {fmtTime(lastRefresh.toISOString())} · auto-refreshes every 30s
          </p>
        </div>
        <button
          className="btn-ghost"
          onClick={load}
          style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, padding: "8px 14px" }}
        >
          <RefreshCw size={13} /> Refresh Now
        </button>
      </div>

      {/* ── Top Stats Grid ─────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14, marginBottom: 28 }}>
        <StatCard icon={Bot}          label="Total Agents"     value={s.agents.total}
          sub={`${s.agents.active} active · ${s.agents.error} error`}
          color="var(--brand-primary)" delay={0} />
        <StatCard icon={MessageSquare} label="Total Messages"  value={fmtNum(s.messages.total)}
          sub={`${s.messages.last_24h} in last 24h`}
          color="var(--brand-accent)"  delay={60} />
        <StatCard icon={GitBranch}     label="Workflows"       value={s.workflows.total}
          sub={`${s.workflows.active} active · ${s.workflows.draft} draft`}
          color="var(--brand-secondary)" delay={120} />
        <StatCard icon={Activity}      label="Total Runs"      value={s.runs.total}
          sub={`${s.runs.completed} ok · ${s.runs.failed} failed`}
          color="var(--status-running)" delay={180} />
        <StatCard icon={Zap}           label="Tokens Used"     value={fmtNum(s.tokens.total_used)}
          sub="cumulative"
          color="var(--status-active)" delay={240} />
        <StatCard icon={DollarSign}    label="Est. Cost"       value={`$${s.tokens.estimated_cost_usd.toFixed(4)}`}
          sub="OpenAI usage"
          color="#34d399" delay={300} />
      </div>

      {/* ── Agent Breakdown ────────────────────────────────────────────────── */}
      <div className="glass-card animate-fade-up" style={{ padding: "18px 22px", marginBottom: 28, animationDelay: "160ms" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 14 }}>
          Agent Status Breakdown
        </div>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          {[
            { label: "Active",   val: s.agents.active,   color: "var(--status-active)" },
            { label: "Inactive", val: s.agents.inactive, color: "var(--status-inactive)" },
            { label: "Error",    val: s.agents.error,    color: "var(--status-error)" },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
              <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{label}</span>
              <span style={{ fontWeight: 700, fontSize: 15, color }}>{val}</span>
            </div>
          ))}
        </div>
        <MiniBar active={s.agents.active} inactive={s.agents.inactive} error={s.agents.error} total={s.agents.total} />
      </div>

      {/* ── Two-column feed ────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 20 }}>

        {/* Recent Messages */}
        <div className="glass-card animate-fade-up" style={{ animationDelay: "200ms" }}>
          <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--bg-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <MessageSquare size={14} color="var(--brand-accent)" />
            <span style={{ fontWeight: 700, fontSize: 13 }}>Recent Messages</span>
            <span className="badge badge-active" style={{ marginLeft: "auto", fontSize: 10 }}>{msgs.length}</span>
          </div>
          <div style={{ maxHeight: 400, overflowY: "auto" }}>
            {msgs.length === 0 && (
              <div style={{ padding: 24, color: "var(--text-secondary)", fontSize: 13, textAlign: "center" }}>No messages yet</div>
            )}
            {msgs.map((m) => (
              <div key={m.id} style={{ padding: "12px 18px", borderBottom: "1px solid var(--bg-border)", display: "flex", gap: 10 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                  background: m.role === "agent" ? "linear-gradient(135deg,var(--brand-primary),var(--brand-secondary))" : "var(--bg-hover)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {m.role === "agent" ? <Bot size={12} color="white" /> : <TrendingUp size={12} color="var(--text-muted)" />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: m.role === "agent" ? "var(--brand-primary)" : "var(--text-secondary)", textTransform: "capitalize" }}>
                      {m.role} · {m.channel}
                    </span>
                    <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>{fmtTime(m.created_at)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {m.content}
                  </div>
                  {m.tokens_used > 0 && (
                    <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 2 }}>{m.tokens_used} tokens</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Workflow Runs */}
        <div className="glass-card animate-fade-up" style={{ animationDelay: "260ms" }}>
          <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--bg-border)", display: "flex", alignItems: "center", gap: 8 }}>
            <Activity size={14} color="var(--status-running)" />
            <span style={{ fontWeight: 700, fontSize: 13 }}>Recent Workflow Runs</span>
            <span className="badge badge-running" style={{ marginLeft: "auto", fontSize: 10 }}>{runs.length}</span>
          </div>
          <div style={{ maxHeight: 400, overflowY: "auto" }}>
            {runs.length === 0 && (
              <div style={{ padding: 24, color: "var(--text-secondary)", fontSize: 13, textAlign: "center" }}>No runs yet</div>
            )}
            {runs.map((r) => {
              const statusColor = STATUS_COLOR[r.status] || "var(--text-secondary)";
              const StatusIcon = r.status === "completed" ? CheckCircle : r.status === "failed" ? XCircle : Loader;
              return (
                <div key={r.id} style={{ padding: "12px 18px", borderBottom: "1px solid var(--bg-border)", display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <StatusIcon size={16} color={statusColor} style={{ flexShrink: 0, marginTop: 2, animation: r.status === "running" ? "spin 1s linear infinite" : "none" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                      <span style={{ fontWeight: 700, fontSize: 12, color: statusColor, textTransform: "capitalize" }}>{r.status}</span>
                      <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>{fmtTime(r.created_at)}</span>
                    </div>
                    <div style={{ fontSize: 10, color: "var(--text-secondary)", fontFamily: "monospace" }}>
                      run/{r.id.slice(0, 12)}…
                    </div>
                    {r.total_tokens > 0 && (
                      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 3 }}>
                        {r.total_tokens} tokens · ${r.total_cost_usd.toFixed(6)}
                      </div>
                    )}
                    {r.error_message && (
                      <div style={{ fontSize: 11, color: "var(--status-error)", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.error_message}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
