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
      data-sidebar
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
        transition: "width 0.2s ease",
        overflowX: "hidden",
      }}
    >
      {/* Logo */}
      <div style={{ padding: "0 20px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
              background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <Zap size={18} color="white" />
          </div>
          <div data-sidebar-label>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)", whiteSpace: "nowrap" }}>Yuno AI</div>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>Orchestration</div>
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
              title={label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 10,
                marginBottom: 4,
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                background: active
                  ? "rgba(220, 38, 38, 0.08)"
                  : "transparent",
                border: active ? "1px solid rgba(220, 38, 38, 0.2)" : "1px solid transparent",
                textDecoration: "none",
                fontSize: 14,
                fontWeight: active ? 600 : 400,
                transition: "all 0.2s ease",
                whiteSpace: "nowrap",
                overflow: "hidden",
              }}
            >
              <Icon size={16} color={active ? "var(--brand-primary)" : "var(--text-secondary)"} style={{ flexShrink: 0 }} />
              <span data-sidebar-label>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        style={{
          padding: "16px 20px 0",
          borderTop: "1px solid var(--bg-border)",
          marginTop: 16,
        }}
      >
        <div data-sidebar-label style={{ fontSize: 11, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>AI Orchestration Platform</div>
        <div data-sidebar-label style={{ fontSize: 11, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>v1.0.0 · Phase 3</div>
      </div>
    </aside>
  );
}
