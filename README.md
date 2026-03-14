# Fracta Intelligence Dashboard

> **Premium misinformation monitoring platform for security analysts and government intelligence teams.**

A production-ready, dark-cyber themed React 18 + Vite 5 dashboard for tracking, analyzing, and responding to disinformation campaigns, deepfakes, bot networks, and coordinated influence operations.

---

## ✦ Features

| Feature | Description |
|---|---|
| **Live Signal Feed** | Real-time ingestion with Supabase Realtime subscriptions |
| **Agent Management** | Create, configure, activate/pause AI intelligence agents |
| **Visual Agent Builder** | Drag-and-drop canvas (no ReactFlow — fully manual SVG + HTML5 drag) |
| **PDF Reports** | 100% client-side PDF generation with jsPDF + autotable |
| **Role-Based Auth** | Admin / Analyst roles with sessionStorage-only tokens |
| **Signal Intelligence** | Sortable table with severity/status filters + detail side panel |
| **Analytics Charts** | Recharts area charts, donut, bar — all dark-themed |
| **Toast System** | Elegant animated notifications for all interactions |

---

## ✦ Tech Stack

- **React 18** + **Vite 5**
- **Tailwind CSS v3.4.14** (exact version — dark cyber theme)
- **React Router v6** — all routing
- **Supabase JS v2** — auth + realtime (sessionStorage tokens only)
- **jsPDF + jspdf-autotable** — client-side PDF generation
- **Recharts** — all charts
- **lucide-react** — all icons
- **No Redux, No Zustand, No React Query, No axios**

---

## ✦ Quick Start

```bash
# 1. Clone / extract the project
cd fracta-dashboard

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your Supabase credentials (optional — demo mode works without it)

# 4. Start dev server
npm run dev
# → http://localhost:3000

# 5. Sign in
# Use the "Admin Demo" or "Analyst Demo" buttons — no Supabase required
# Or provide real Supabase credentials in .env for production auth
```

---

## ✦ Environment Variables

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Both are **optional** — the app runs in full demo mode without them.

---

## ✦ Supabase Setup (Production)

Run this SQL in your Supabase SQL editor:

```sql
-- Signals table
create table public.signals (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  source text,
  category text,
  severity text check (severity in ('Low', 'Medium', 'High', 'Critical')),
  status text check (status in ('Active', 'Reviewing', 'Escalated', 'Resolved', 'Archived')) default 'Active',
  platform text,
  reach bigint default 0,
  engagement bigint default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Agents table
create table public.agents (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text,
  status text check (status in ('active', 'paused', 'inactive')) default 'inactive',
  priority text check (priority in ('Low', 'Medium', 'High', 'Critical')) default 'Medium',
  description text,
  platform_targets text[],
  workflow jsonb,
  total_signals integer default 0,
  threats_detected integer default 0,
  actions_taken integer default 0,
  accuracy numeric(5,2) default 0,
  last_run_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.signals enable row level security;
alter table public.agents enable row level security;

-- Policies (allow authenticated users)
create policy "Allow authenticated read signals" on public.signals
  for select to authenticated using (true);

create policy "Allow authenticated write signals" on public.signals
  for all to authenticated using (true);

create policy "Allow authenticated read agents" on public.agents
  for select to authenticated using (true);

create policy "Allow authenticated write agents" on public.agents
  for all to authenticated using (true);

-- Enable Realtime on signals
alter publication supabase_realtime add table public.signals;
alter publication supabase_realtime add table public.agents;
```

---

## ✦ Project Structure

```
src/
├── App.jsx                        # Router + providers
├── main.jsx                       # React entry
├── index.css                      # Global styles + Tailwind layers
├── context/
│   ├── AuthContext.jsx             # Auth state + demo login
│   ├── AppContext.jsx              # Global data (signals, agents, stats)
│   └── ToastContext.jsx            # Toast notification system
├── lib/
│   ├── supabase.js                 # Supabase client + auth helpers
│   └── generateReport.js          # jsPDF report generation
├── components/
│   ├── Layout/
│   │   ├── Layout.jsx              # Shell with sidebar + topbar
│   │   ├── Sidebar.jsx             # Collapsible nav sidebar
│   │   └── TopBar.jsx              # Search, notifications, user menu
│   ├── UI/
│   │   ├── StatCard.jsx            # Metric stat cards
│   │   ├── Modal.jsx               # Reusable modal dialog
│   │   ├── Badge.jsx               # Severity + status badges
│   │   ├── Skeleton.jsx            # Loading skeleton components
│   │   └── ConfirmDialog.jsx       # Confirm action dialog
│   ├── Dashboard/
│   │   ├── ThreatChart.jsx         # 24h area chart (Recharts)
│   │   ├── PlatformChart.jsx       # Donut platform breakdown
│   │   ├── RecentSignals.jsx       # Live signal feed widget
│   │   └── AgentStatusPanel.jsx    # Agent status overview
│   ├── Signals/
│   │   ├── SignalTable.jsx         # Sortable signals table
│   │   └── SignalDetailPanel.jsx   # Signal detail side panel
│   ├── Agents/
│   │   ├── AgentCard.jsx           # Agent card with actions
│   │   └── CreateAgentModal.jsx    # Create/edit agent form
│   └── AgentBuilder/
│       ├── Canvas.jsx              # Main drag canvas (no ReactFlow!)
│       ├── CanvasNode.jsx          # Individual draggable node
│       └── ConnectionSVG.jsx       # SVG bezier connections
└── pages/
    ├── LoginPage.jsx               # Auth screen with demo login
    ├── DashboardPage.jsx           # Main overview
    ├── SignalsPage.jsx             # Signal monitoring
    ├── AgentsPage.jsx              # Agent management
    ├── AgentBuilderPage.jsx        # Visual workflow builder
    ├── ReportsPage.jsx             # PDF report generation
    ├── SettingsPage.jsx            # System settings
    └── NotFoundPage.jsx            # 404
```

---

## ✦ Agent Builder Canvas

The canvas is built **entirely without ReactFlow**:

- **HTML5 drag** via `onMouseDown` / `onMouseMove` / `onMouseUp` events
- **Grid snapping** to 20px increments
- **SVG bezier curves** for connections with animated flow dots on hover
- **Pan** with Alt+drag or middle-mouse
- **Zoom** with scroll wheel (0.3x – 2x range)
- **Port-based connection** — click the → button on a node, then click the destination
- **Inline config panels** for each node type (trigger, filter, analyzer, etc.)

---

## ✦ PDF Report Generation

Reports are generated 100% client-side using `jsPDF` + `jspdf-autotable`:

```js
import { generateAgentReport } from './lib/generateReport'
generateAgentReport(agent, signals, executions)
// → Downloads agent-name-timestamp.pdf directly
```

The PDF includes:
- Dark-cyber styled header with purple accent bar
- Agent metadata + status
- 4-metric performance grid
- Recent signals table (up to 15 rows)
- Execution history table
- Page footer with pagination

---

## ✦ Demo Mode

The app ships with complete demo data — **no Supabase required**:

- 8 pre-seeded signals across all platforms and severities
- 6 pre-configured agents with realistic stats
- Simulated realtime: new signals appear every ~8 seconds automatically
- Two demo login roles: **Admin** (full access) and **Analyst** (read + analyze)

---

## ✦ Build for Production

```bash
npm run build
# Output in ./dist — deploy to Vercel, Netlify, or any static host
```

---

*Fracta Dashboard v1.0 — Built with React 18 + Vite 5 + Tailwind CSS v3.4.14*

**Advanced Misinformation Intelligence Platform**

A production-ready, full-featured intelligence dashboard for detecting, analyzing, and responding to coordinated disinformation campaigns and synthetic media threats.

---

## ✨ Features

- **Live Signals Feed** — Real-time signal ingestion with severity filtering, multi-column sort, and CSV export
- **Agent Management** — Create, configure, pause/activate intelligence agents with accuracy tracking
- **Visual Agent Builder** — Manual canvas with drag-and-drop nodes, Bezier SVG connections, zoom/pan (no ReactFlow)
- **Report Generation** — Client-side PDF reports with jsPDF/autotable — zero server dependency
- **Recharts Dashboards** — Area charts, donut charts, bar charts with custom dark tooltips
- **Realtime Updates** — Supabase realtime subscription (+ polling fallback in demo mode)
- **Auth System** — Supabase Auth with sessionStorage token storage + Demo mode bypass
- **Toast Notifications** — Slide-up toasts for every user action
- **Fully Responsive** — Collapsible sidebar, responsive grid layouts

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite 5 |
| Styling | Tailwind CSS v3.4.14 |
| Routing | React Router v6 |
| State | React Context + useState/useEffect |
| Database | Supabase (PostgreSQL + Realtime) |
| Auth | Supabase Auth (sessionStorage) |
| Charts | Recharts |
| PDF | jsPDF + jspdf-autotable |
| Icons | lucide-react |
| HTTP | Native fetch (no axios) |

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

### 3. Set up Supabase (optional — demo mode works without it)
Run the SQL in `supabase/schema.sql` in your Supabase project SQL editor.

### 4. Start development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

### 5. Demo Login
Click **Admin Demo** or **Analyst Demo** on the login page — no Supabase required.

---

## 📁 Project Structure

```
src/
├── components/
│   ├── AgentBuilder/     # Canvas, CanvasNode, ConnectionSVG
│   ├── Agents/           # AgentCard, CreateAgentModal
│   ├── Dashboard/        # ThreatChart, PlatformChart, RecentSignals, AgentStatusPanel
│   ├── Layout/           # Layout, Sidebar, TopBar
│   ├── Signals/          # SignalTable, SignalDetailPanel
│   └── UI/               # StatCard, Modal, Badge, Skeleton, ConfirmDialog
├── context/
│   ├── AuthContext.jsx   # Auth state + demo login
│   ├── AppContext.jsx    # Global data state + mock data
│   └── ToastContext.jsx  # Toast notification system
├── lib/
│   ├── supabase.js       # Supabase client + auth helpers
│   └── generateReport.js # jsPDF agent report generator
├── pages/
│   ├── LoginPage.jsx
│   ├── DashboardPage.jsx
│   ├── SignalsPage.jsx
│   ├── AgentsPage.jsx
│   ├── AgentBuilderPage.jsx
│   ├── ReportsPage.jsx
│   ├── SettingsPage.jsx
│   └── NotFoundPage.jsx
├── App.jsx
├── main.jsx
└── index.css
```

---

## 🗄 Supabase Schema

```sql
-- Agents table
create table agents (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text not null,
  status text default 'inactive',
  priority text default 'Medium',
  description text,
  platform_targets text[],
  total_signals integer default 0,
  threats_detected integer default 0,
  actions_taken integer default 0,
  accuracy numeric(5,2) default 0,
  workflow jsonb,
  last_run_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Signals table
create table signals (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  source text,
  category text,
  severity text default 'Medium',
  status text default 'Active',
  platform text,
  engagement integer default 0,
  reach integer default 0,
  raw_data jsonb,
  agent_id uuid references agents(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row Level Security
alter table agents enable row level security;
alter table signals enable row level security;

-- Policies (adjust for your auth setup)
create policy "Authenticated users can read agents" on agents
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can manage agents" on agents
  for all using (auth.role() = 'authenticated');

create policy "Authenticated users can read signals" on signals
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can manage signals" on signals
  for all using (auth.role() = 'authenticated');

-- Realtime publication
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime for table signals, agents;
commit;
```

---

## 🎨 Design System

Colors defined in `tailwind.config.js`:
- `bg`: `#0D0D1A` — Main background
- `surface`: `#1A1A2E` — Card surfaces
- `primary`: `#6C63FF` — Primary accent (violet)
- `accent`: `#00D4FF` — Info/cyan
- `accent-green`: `#00FF88` — Success/active
- `accent-red`: `#FF4560` — Critical/danger
- `accent-yellow`: `#FFB347` — Warning

---

## 📜 License

Restricted — Internal use only.
