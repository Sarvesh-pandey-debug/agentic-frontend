# Yuno AI — Frontend

Next.js frontend for the **AI Agent Orchestration Platform**.

Provides the visual UI for creating agents, building workflows, monitoring runs, and chatting with agents.

---

## 🚀 Quick Start

```bash
# 1. Copy env and set the backend URL
cp .env.example .env

# 2a. Run with Docker Compose
docker compose up --build -d

# 2b. OR run locally
npm install
npm run dev

# Frontend is live at:
# http://localhost:3000
```

> **Note:** The backend must be running at `NEXT_PUBLIC_API_URL` (default: `http://localhost:8000`)

---

## 📁 Structure

```
frontend/
├── app/                      # Next.js App Router
│   ├── (dashboard)/          # Dashboard layout group
│   │   ├── agents/page.tsx   # Agents list & management
│   │   ├── workflows/        # Workflow builder (Phase 3)
│   │   ├── monitor/          # Live monitoring (Phase 5)
│   │   ├── messages/         # Message history
│   │   └── settings/
│   ├── layout.tsx            # Root layout
│   ├── page.tsx              # Redirects to /agents
│   └── globals.css           # Design system (dark theme)
├── components/
│   ├── Sidebar.tsx           # Navigation sidebar
│   └── agents/
│       ├── AgentCard.tsx     # Agent card component
│       └── CreateAgentModal.tsx  # Create agent form
├── store/
│   └── agentStore.ts         # Zustand state management
├── lib/
│   └── api.ts                # Axios API client
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## 🔑 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL | `http://localhost:8000` |

---

## 📦 Tech Stack

| Tool | Purpose |
|---|---|
| Next.js 15 | React framework (App Router) |
| TypeScript | Type safety |
| Tailwind CSS | Utility-first styling |
| Zustand | Client state management |
| Axios | HTTP API client |
| React Flow | Visual workflow builder (Phase 3) |
| Lucide React | Icon library |
