"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Send, X, RefreshCw, Zap, Loader2 } from "lucide-react";
import { Agent } from "@/store/agentStore";
import { useChatStore } from "@/store/chatStore";

interface Props {
  agent: Agent;
  onClose: () => void;
}

export default function ChatModal({ agent, onClose }: Props) {
  const { getMessages, getCurrentSessionId, sendMessage, newSession, loading, error } =
    useChatStore();

  const messages = getMessages(agent.id);
  const sessionId = getCurrentSessionId(agent.id);
  const isLoading = loading[agent.id] ?? false;
  const err = error[agent.id] ?? null;

  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Focus input on open
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    await sendMessage(agent.id, text);
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(7,7,17,0.85)",
        backdropFilter: "blur(10px)",
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="glass-card animate-fade-up"
        style={{
          width: "100%",
          maxWidth: 720,
          height: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 20px",
            borderBottom: "1px solid var(--bg-border)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Bot size={18} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>
                {agent.name}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                {agent.model} ·{" "}
                {sessionId ? (
                  <span style={{ color: "var(--brand-accent)", fontFamily: "monospace" }}>
                    {sessionId.slice(0, 8)}…
                  </span>
                ) : (
                  "new session"
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn-ghost"
              style={{ padding: "6px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}
              onClick={() => newSession(agent.id)}
              title="New session"
              id="chat-new-session"
            >
              <RefreshCw size={12} /> New Chat
            </button>
            <button
              className="btn-ghost"
              style={{ padding: 8 }}
              onClick={onClose}
              id="chat-close-btn"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {messages.length === 0 && !isLoading && (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted)",
                gap: 12,
                textAlign: "center",
                paddingTop: 60,
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: "rgba(99,102,241,0.08)",
                  border: "1px solid var(--bg-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Zap size={26} color="var(--brand-primary)" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 4 }}>
                  Ready to chat
                </div>
                <div style={{ fontSize: 13 }}>
                  Send a message to start talking with <strong>{agent.name}</strong>
                </div>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                display: "flex",
                justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                animation: "fadeUp 0.3s ease both",
              }}
            >
              <div
                style={{
                  maxWidth: "75%",
                  padding: "10px 14px",
                  borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                  background:
                    msg.role === "user"
                      ? "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))"
                      : "var(--bg-card)",
                  border: msg.role === "agent" ? "1px solid var(--bg-border)" : "none",
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: msg.role === "user" ? "#ffffff" : "var(--text-primary)",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {msg.content}
                {msg.role === "agent" && msg.tokens_used ? (
                  <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 6 }}>
                    {msg.tokens_used} tokens
                  </div>
                ) : null}
              </div>
            </div>
          ))}

          {/* Loading bubble */}
          {isLoading && (
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <div
                style={{
                  padding: "10px 16px",
                  borderRadius: "16px 16px 16px 4px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--bg-border)",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Loader2 size={14} color="var(--brand-primary)" style={{ animation: "spin 1s linear infinite" }} />
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Thinking…</span>
              </div>
            </div>
          )}

          {/* Error */}
          {err && (
            <div
              style={{
                background: "rgba(248,113,113,0.1)",
                border: "1px solid rgba(248,113,113,0.3)",
                borderRadius: 10,
                padding: "10px 14px",
                fontSize: 13,
                color: "var(--status-error)",
              }}
            >
              ⚠ {err}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input area */}
        <div
          style={{
            borderTop: "1px solid var(--bg-border)",
            padding: "14px 20px",
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
            flexShrink: 0,
          }}
        >
          <textarea
            ref={inputRef}
            id="chat-input"
            className="input-base"
            placeholder={`Message ${agent.name}… (Enter to send, Shift+Enter for newline)`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            style={{
              flex: 1,
              resize: "none",
              minHeight: 42,
              maxHeight: 120,
              lineHeight: 1.5,
              overflowY: "auto",
            }}
            disabled={isLoading}
          />
          <button
            id="chat-send-btn"
            className="btn-primary"
            style={{
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexShrink: 0,
              opacity: !input.trim() || isLoading ? 0.5 : 1,
              cursor: !input.trim() || isLoading ? "not-allowed" : "pointer",
            }}
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
          >
            <Send size={14} />
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
