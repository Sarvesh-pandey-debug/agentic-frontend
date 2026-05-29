"use client";

import { useState } from "react";
import api from "@/lib/api";
import { Settings, Send, CheckCircle, XCircle, Loader, Info, ExternalLink } from "lucide-react";

interface WebhookInfo {
  ok: boolean;
  result?: { url?: string; has_custom_certificate?: boolean; pending_update_count?: number };
  description?: string;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass-card animate-fade-up" style={{ marginBottom: 20 }}>
      <div style={{
        padding: "16px 22px", borderBottom: "1px solid var(--bg-border)",
        fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 8,
      }}>
        <Settings size={15} color="var(--brand-primary)" />
        {title}
      </div>
      <div style={{ padding: "20px 22px" }}>{children}</div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{
        display: "block", fontSize: 11, fontWeight: 700,
        color: "var(--text-secondary)", textTransform: "uppercase",
        letterSpacing: "0.06em", marginBottom: 6,
      }}>{label}</label>
      {children}
      {hint && <p style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 5 }}>{hint}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const [botToken,    setBotToken]    = useState("");
  const [webhookUrl,  setWebhookUrl]  = useState("");
  const [saving,      setSaving]      = useState(false);
  const [registerMsg, setRegisterMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [webhookInfo, setWebhookInfo] = useState<WebhookInfo | null>(null);
  const [checking,    setChecking]    = useState(false);

  // Register webhook with Telegram
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setRegisterMsg(null);
    try {
      // Save webhook URL via backend env — here we just call the set-webhook API
      const res = await api.post("/api/v1/messaging/telegram/set-webhook");
      setRegisterMsg({ ok: true, text: "Webhook registered successfully! ✅" });
    } catch (err: any) {
      setRegisterMsg({ ok: false, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  // Check current webhook status
  const checkWebhook = async () => {
    setChecking(true);
    try {
      const { data } = await api.get<WebhookInfo>("/api/v1/messaging/telegram/webhook-info");
      setWebhookInfo(data);
    } catch (err: any) {
      setWebhookInfo({ ok: false, description: err.message });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{
          fontSize: 28, fontWeight: 800, marginBottom: 4,
          background: "linear-gradient(135deg, var(--text-primary), var(--brand-primary))",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        }}>Settings</h1>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Platform configuration and external integrations
        </p>
      </div>

      {/* ── Telegram Integration ─────────────────────────────────────────── */}
      <Section title="Telegram Integration">
        {/* Info alert */}
        <div style={{
          background: "rgba(99,102,241,0.07)", border: "1px solid rgba(99,102,241,0.2)",
          borderRadius: 10, padding: "12px 16px", marginBottom: 22,
          display: "flex", gap: 10, alignItems: "flex-start",
        }}>
          <Info size={15} color="var(--brand-primary)" style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            <strong style={{ color: "var(--text-primary)" }}>Setup steps:</strong>
            {" "}Message <code style={{ background: "rgba(99,102,241,0.15)", padding: "1px 5px", borderRadius: 4 }}>@BotFather</code> on Telegram
            → create a new bot → copy the token → add it to <code style={{ background: "rgba(99,102,241,0.15)", padding: "1px 5px", borderRadius: 4 }}>backend/.env</code>{" "}
            as <code style={{ background: "rgba(99,102,241,0.15)", padding: "1px 5px", borderRadius: 4 }}>TELEGRAM_BOT_TOKEN</code>.
            Then expose your backend with ngrok and set <code style={{ background: "rgba(99,102,241,0.15)", padding: "1px 5px", borderRadius: 4 }}>TELEGRAM_WEBHOOK_URL</code>.
            Restart Docker, then click Register below.
          </div>
        </div>

        <Field label="Bot Token" hint="Set TELEGRAM_BOT_TOKEN in backend/.env and restart Docker">
          <input
            id="telegram-token"
            className="input-base"
            placeholder="Already configured in backend/.env (e.g. 7xxxxxxx:AAF…)"
            value={botToken}
            onChange={(e) => setBotToken(e.target.value)}
          />
        </Field>

        <Field label="Webhook URL" hint="Your public HTTPS URL: e.g. https://abc123.ngrok.io/api/v1/messaging/telegram/webhook">
          <input
            id="telegram-webhook"
            className="input-base"
            placeholder="Set TELEGRAM_WEBHOOK_URL in backend/.env"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
          />
        </Field>

        {/* Register webhook */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            id="register-webhook-btn"
            className="btn-primary"
            onClick={handleRegister}
            disabled={saving}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            {saving ? <Loader size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={14} />}
            {saving ? "Registering…" : "Register Webhook"}
          </button>

          <button
            id="check-webhook-btn"
            className="btn-ghost"
            onClick={checkWebhook}
            disabled={checking}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            {checking ? <Loader size={14} style={{ animation: "spin 1s linear infinite" }} /> : <CheckCircle size={14} />}
            Check Status
          </button>
        </div>

        {/* Result message */}
        {registerMsg && (
          <div style={{
            marginTop: 14, padding: "10px 14px", borderRadius: 10, fontSize: 13,
            background: registerMsg.ok ? "rgba(34,211,238,0.08)" : "rgba(248,113,113,0.08)",
            border: `1px solid ${registerMsg.ok ? "rgba(34,211,238,0.2)" : "rgba(248,113,113,0.2)"}`,
            color: registerMsg.ok ? "var(--status-active)" : "var(--status-error)",
            display: "flex", alignItems: "center", gap: 8,
          }}>
            {registerMsg.ok ? <CheckCircle size={14} /> : <XCircle size={14} />}
            {registerMsg.text}
          </div>
        )}

        {/* Webhook info */}
        {webhookInfo && (
          <div style={{
            marginTop: 14, padding: "14px 16px", borderRadius: 10,
            background: webhookInfo.ok ? "rgba(99,102,241,0.06)" : "rgba(248,113,113,0.06)",
            border: `1px solid ${webhookInfo.ok ? "rgba(99,102,241,0.2)" : "rgba(248,113,113,0.2)"}`,
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: "var(--text-primary)" }}>
              Webhook Info
            </div>
            {webhookInfo.result?.url ? (
              <div style={{ fontSize: 12, color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: 4 }}>
                <div><strong>URL:</strong> {webhookInfo.result.url}</div>
                <div><strong>Pending updates:</strong> {webhookInfo.result.pending_update_count ?? 0}</div>
              </div>
            ) : (
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {webhookInfo.description || "No webhook registered yet."}
              </div>
            )}
          </div>
        )}
      </Section>

      {/* ── Platform Info ────────────────────────────────────────────────── */}
      <Section title="Platform Information">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {[
            { label: "Backend",      value: "FastAPI + Python 3.11" },
            { label: "Agent Runtime", value: "LangGraph + LangChain" },
            { label: "Database",     value: "PostgreSQL 15" },
            { label: "Cache",        value: "Redis 7" },
            { label: "Frontend",     value: "Next.js + TypeScript" },
            { label: "LLM Provider", value: "OpenAI (gpt-4o-mini default)" },
          ].map(({ label, value }) => (
            <div key={label} style={{
              background: "var(--bg-hover)", borderRadius: 10, padding: "12px 16px",
              border: "1px solid var(--bg-border)",
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a href="http://localhost:8000/docs" target="_blank" rel="noopener"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}
            className="btn-ghost">
            <ExternalLink size={13} /> API Docs (Swagger)
          </a>
          <a href="http://localhost:8000/redoc" target="_blank" rel="noopener"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}
            className="btn-ghost">
            <ExternalLink size={13} /> ReDoc
          </a>
        </div>
      </Section>
    </div>
  );
}
