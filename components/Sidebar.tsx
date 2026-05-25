"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, GitBranch, BarChart3, Settings, Zap, MessageSquare } from "lucide-react";

const NAV_ITEMS = [
  { href: "/agents",    icon: Bot,           label: "Agents" },
  { href: "/workflows", icon: GitBranch,     label: "Workflows" },
  { href: "/monitor",   icon: BarChart3,     label: "Monitor" },
  { href: "/messages",  icon: MessageSquare, label: "Messages" },
  { href: "/settings",  icon: Settings,      label: "Settings" },
];

export default function Sidebar() {
  const path = usePathname();

  return (
    <aside
      style={{
        width: 240,
        minHeight: "100vh",
        background: "var(--bg-surface)",
        borderRight: "1px solid var(--bg-border)",
        display: "flex",
        flexDirection: "column",
        padding: "24px 0",
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 50,
      }}
    >
      {/* Logo */}
      <div style={{ padding: "0 24px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Zap size={18} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>
              Yuno AI
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Orchestration</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: "0 12px" }}>
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const active = path?.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 10,
                marginBottom: 4,
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                background: active
                  ? "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))"
                  : "transparent",
                border: active ? "1px solid rgba(99,102,241,0.3)" : "1px solid transparent",
                textDecoration: "none",
                fontSize: 14,
                fontWeight: active ? 600 : 400,
                transition: "all 0.2s ease",
              }}
            >
              <Icon size={16} color={active ? "var(--brand-primary)" : "var(--text-muted)"} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        style={{
          padding: "16px 24px 0",
          borderTop: "1px solid var(--bg-border)",
          marginTop: 16,
        }}
      >
        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
          AI Orchestration Platform
        </div>
        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>v1.0.0 · Phase 1</div>
      </div>
    </aside>
  );
}
