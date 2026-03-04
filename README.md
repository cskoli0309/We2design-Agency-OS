# AgencyOS — we2design

> Internal agency management system built for **we2design** by Chaitanya.
> Track clients, projects, tasks, budgets, payments, team workload, and outsourced developers in one place.

---

## Quick Start (3 steps)

### 1. Install dependencies
```bash
cd agency-os
npm install
```

### 2. Set up database + seed demo data
```bash
npm run setup
```

This will:
- Create the SQLite database at `prisma/dev.db`
- Create all tables
- Seed 6 clients, 10 projects, 3 vendors, 4 users, tasks, payments, and time logs

### 3. Run the app
```bash
npm run dev
```

Open **http://localhost:3000** — you'll be redirected to the login page.

---

## Login Credentials

| Name | Email | Password | Role |
|------|-------|----------|------|
| Chaitanya Koli | chaitanya@we2design.in | admin123 | **Admin** |
| Gungun | gungun@we2design.in | team123 | **Manager** |
| Priya Sharma | priya@we2design.in | team123 | Team |
| Rahul Verma | rahul@we2design.in | team123 | Team |

---

## Role Permissions

| Feature | Admin | Manager | Team |
|---------|-------|---------|------|
| View everything | ✅ | ✅ | ✅ |
| Create/Edit clients, projects, payments | ✅ | ✅ | ❌ |
| Update task status & log time | ✅ | ✅ | ✅ |
| Update project status | ✅ | ✅ | ✅ |
| Manage users/vendors | ✅ | ✅ | ❌ |
| Delete anything | ✅ | ❌ | ❌ |

---

## Features

### 📊 Executive Dashboard
- Month-on-Month revenue comparison
- Active pipeline (Leads → Active projects)
- Team workload summary (overloaded / balanced / underutilized)
- Projects due this week
- Upcoming payments
- Risk alerts (overdue, no follow-up, blocked tasks)

### 📁 Projects
- **Table view** with all columns: client, work type, status, budget, pending, payment, timeline, follow-up
- **Kanban view** grouped by project status
- Search, filter by work type / status / priority / payment
- Risk score indicator (overdue + pending + no follow-up + blocked tasks)
- Full project detail page with tasks, activity log, team, payment summary

### 👥 Clients
- Client cards with total budget / pending / active projects
- Client detail page with all related projects
- Filter by acquisition source

### 💰 Payments
- Full ledger with overdue highlights
- Revenue by work type chart
- Edit payment status, received amount, expected date
- Export to CSV

### ⚡ Capacity & Workload
- Weekly capacity vs assigned hours per team member
- Utilization bars with Overloaded / Balanced / Underutilized status
- **Founder View** toggle — focus on your own workload
- Drill-down per person: which tasks and projects are consuming their time

### 📈 Insights (Rule-Based AI)
- Work type profitability metrics (revenue, avg value, delivery days, payment delay risk)
- "Take More Of X" recommendations based on scoring
- Operational alerts (no tasks, no follow-up, overloaded members, high pending)

### ✅ Tasks
- Per-project task management with estimated hours
- Time logging from any task
- Website projects support vendor task assignment
- Status: To Do → Doing → Blocked → Done

### 🔧 Vendors
- Track outsource developers with rate, reliability score, project count
- Vendors are only assignable on Website projects (enforced by rules)

### 📋 Activity Log
- Full audit trail: who changed what, when
- Grouped by date, filterable per project

---

## Project Rules (Enforced)

1. **Website projects** → vendor assignment is required. Vendor tasks are allowed.
2. **Non-website projects** → only internal team assignment allowed.
3. **Auto-calculated**: timeline_days, pending amount, payment status, utilization %.
4. **Risk score**: +2 overdue, +1 pending payment, +1 no follow-up, +1 blocked tasks.

---

## Data Export

```
/api/export?type=projects   → Projects CSV
/api/export?type=payments   → Payments CSV
```

---

## Add New Team Member

1. Go to **Team** page → **Add Member**
2. Or run in code:
```bash
# Add from the database studio
npm run db:studio
```

---

## Free Deployment Options

### Option A: Vercel (Recommended — Free tier)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Then switch DATABASE_URL to a free hosted database:
# → Neon (PostgreSQL): https://neon.tech
# → PlanetScale (MySQL): https://planetscale.com
# → Turso (SQLite on edge): https://turso.tech
```

Update `prisma/schema.prisma` datasource:
```prisma
datasource db {
  provider = "postgresql"  # or mysql
  url      = env("DATABASE_URL")
}
```

### Option B: Railway.app (Free tier)
- Deploy directly from GitHub
- Add PostgreSQL add-on (free tier)
- Set environment variables

### Option C: Render.com (Free tier)
- Web service + SQLite (persistent disk)
- Keep SQLite with `DATABASE_URL="file:/data/dev.db"`

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 14 (App Router) |
| Database | SQLite via Prisma ORM |
| Auth | NextAuth.js v4 (JWT) |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Icons | Lucide React |
| Language | TypeScript |

---

## Useful Commands

```bash
npm run dev          # Start development server
npm run build        # Production build
npm run db:push      # Sync schema to DB (no seed)
npm run db:seed      # Re-seed demo data
npm run db:studio    # Open Prisma Studio (DB GUI)
npm run setup        # Fresh setup (push + seed)
```

---

Built with ❤ for **we2design** · Chaitanya Koli
