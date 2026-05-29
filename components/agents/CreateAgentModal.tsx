"use client";

import { useState } from "react";
import { useAgentStore, AgentCreate } from "@/store/agentStore";
import { X, ChevronDown, Plus, Minus } from "lucide-react";

const AVAILABLE_TOOLS = ["web_search", "calculator", "code_interpreter", "file_reader", "email_sender"];
const AVAILABLE_CHANNELS = ["telegram", "slack", "whatsapp"];
const MODELS = ["gpt-4o-mini", "gpt-4o", "gpt-4-turbo", "gpt-3.5-turbo"];

interface Props {
  onClose: () => void;
}

const DEFAULT_FORM: AgentCreate = {
  name: "",
  role: "",
  description: "",
  model: "gpt-4o-mini",
  system_prompt: "You are a helpful AI assistant.",
  temperature: 0.7,
  max_tokens: 2048,
  tools: [],
  skills: [],
  guardrails: {},
  memory_enabled: true,
  memory_config: {},
  schedule_enabled: false,
  schedule_cron: "",
  channels: [],
  channel_config: {},
  interaction_rules: {},
};

export default function CreateAgentModal({ onClose }: Props) {
  const { createAgent } = useAgentStore();
  const [form, setForm] = useState<AgentCreate>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof AgentCreate, value: any) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleList = (key: "tools" | "channels", val: string) => {
    const arr = form[key] as string[];
    set(key, arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.system_prompt.trim()) {
      setError("Name and system prompt are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createAgent(form);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(7,7,17,0.8)",
        backdropFilter: "blur(8px)",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="glass-card animate-fade-up"
        style={{ width: "100%", maxWidth: 640, maxHeight: "90vh", overflowY: "auto" }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 24px",
            borderBottom: "1px solid var(--bg-border)",
          }}
        >
          <div>
            <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 2 }}>Create New Agent</h2>
            <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Configure your AI agent's identity and behaviour</p>
          </div>
          <button
            className="btn-ghost"
            style={{ padding: 8 }}
            onClick={onClose}
            id="modal-close-btn"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: 24 }}>
          {error && (
            <div
              style={{
                background: "rgba(248,113,113,0.1)",
                border: "1px solid rgba(248,113,113,0.3)",
                borderRadius: 10,
                padding: "12px 16px",
                color: "var(--status-error)",
                marginBottom: 20,
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <Field label="Agent Name *">
              <input
                id="agent-name"
                className="input-base"
                placeholder="e.g. Customer Support Bot"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </Field>
            <Field label="Role *">
              <input
                id="agent-role"
                className="input-base"
                placeholder="e.g. Support Agent"
                value={form.role}
                onChange={(e) => set("role", e.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="Description" style={{ marginBottom: 16 }}>
            <input
              id="agent-description"
              className="input-base"
              placeholder="What does this agent do?"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 16 }}>
            <Field label="Model">
              <select
                id="agent-model"
                className="input-base"
                value={form.model}
                onChange={(e) => set("model", e.target.value)}
                style={{ cursor: "pointer" }}
              >
                {MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label={`Temperature: ${form.temperature}`}>
              <input
                id="agent-temperature"
                type="range"
                min={0} max={2} step={0.1}
                value={form.temperature}
                onChange={(e) => set("temperature", parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "var(--brand-primary)", marginTop: 10 }}
              />
            </Field>
            <Field label="Max Tokens">
              <input
                id="agent-max-tokens"
                className="input-base"
                type="number"
                min={1} max={128000}
                value={form.max_tokens}
                onChange={(e) => set("max_tokens", parseInt(e.target.value))}
              />
            </Field>
          </div>

          <Field label="System Prompt *" style={{ marginBottom: 16 }}>
            <textarea
              id="agent-system-prompt"
              className="input-base"
              placeholder="You are a helpful AI assistant..."
              value={form.system_prompt}
              onChange={(e) => set("system_prompt", e.target.value)}
              rows={4}
              style={{ resize: "vertical" }}
              required
            />
          </Field>

          {/* Tools */}
          <Field label="Tools" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              {AVAILABLE_TOOLS.map((tool) => {
                const selected = (form.tools as string[]).includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    id={`tool-${tool}`}
                    onClick={() => toggleList("tools", tool)}
                    style={{
                      padding: "5px 14px",
                      borderRadius: 999,
                      fontSize: 12,
                      border: selected ? "1px solid var(--brand-primary)" : "1px solid var(--bg-border)",
                      background: selected ? "rgba(99,102,241,0.15)" : "var(--bg-card)",
                      color: selected ? "var(--brand-primary)" : "var(--text-secondary)",
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    {tool}
                  </button>
                );
              })}
            </div>
          </Field>

          {/* Channels */}
          <Field label="Messaging Channels" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              {AVAILABLE_CHANNELS.map((ch) => {
                const selected = (form.channels as string[]).includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    id={`channel-${ch}`}
                    onClick={() => toggleList("channels", ch)}
                    style={{
                      padding: "5px 14px",
                      borderRadius: 999,
                      fontSize: 12,
                      border: selected ? "1px solid var(--brand-accent)" : "1px solid var(--bg-border)",
                      background: selected ? "rgba(6,182,212,0.15)" : "var(--bg-card)",
                      color: selected ? "var(--brand-accent)" : "var(--text-secondary)",
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    {ch === "telegram" ? "📱 Telegram" : ch === "slack" ? "💬 Slack" : "🟢 WhatsApp"}
                  </button>
                );
              })}
            </div>
          </Field>

          {/* Memory */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <label style={{ fontSize: 13, color: "var(--text-secondary)" }}>Memory enabled</label>
            <button
              type="button"
              id="agent-memory-toggle"
              onClick={() => set("memory_enabled", !form.memory_enabled)}
              style={{
                width: 44,
                height: 24,
                borderRadius: 999,
                background: form.memory_enabled ? "var(--brand-primary)" : "var(--bg-card)",
                border: "1px solid var(--bg-border)",
                cursor: "pointer",
                position: "relative",
                transition: "background 0.2s",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  left: form.memory_enabled ? 22 : 3,
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "white",
                  transition: "left 0.2s",
                }}
              />
            </button>
          </div>

          {/* Footer buttons */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
            <button type="button" className="btn-ghost" onClick={onClose} id="modal-cancel-btn">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving} id="modal-create-btn">
              {saving ? "Creating..." : "Create Agent"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children, style }: { label: string; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={style}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}
