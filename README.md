# Splitr

A self-hosted alternative to Splitwise. Track shared expenses, split bills, and settle up with friends — built with Next.js and Supabase.

## Features

- **Groups** — Create expense groups (trips, households, projects) with a shared currency
- **Expenses** — Add expenses with four split modes: equal, exact amounts, percentages, or shares
- **Balances** — Real-time debt calculation with automatic simplification (minimises transactions)
- **Settle up** — Record payments with pre-filled quick-settle suggestions
- **Activity feed** — Full audit trail of every change in a group
- **Recurring expenses** — Schedule daily / weekly / monthly / yearly expenses, pause or cancel anytime
- **Invite members** — Add people to a group by email address

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router, React 19) |
| Database & Auth | Supabase (PostgreSQL + Row Level Security) |
| Styling | Tailwind CSS v4 |
| Language | TypeScript |

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)

### 1. Clone and install

```bash
git clone <your-repo-url>
cd Splitr
npm install
```

### 2. Set up the database

Open the **SQL Editor** in your Supabase dashboard and run the contents of [`supabase/schema.sql`](supabase/schema.sql).

This creates all tables, triggers (auto-create profile on signup), and Row Level Security policies.

### 3. Configure environment variables

Copy the example file and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Both values are in **Supabase Dashboard → Settings → API**.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll land on the login page.

## Project Structure

```
src/
├── app/
│   ├── (auth)/                  # Login & signup (no sidebar)
│   ├── (app)/                   # Main app shell (requires auth)
│   │   ├── dashboard/           # Groups overview + net balance
│   │   └── groups/
│   │       ├── new/             # Create group
│   │       └── [id]/            # Group detail
│   │           ├── expenses/new/  # Add expense
│   │           ├── settle/        # Settle up
│   │           ├── activity/      # Event timeline
│   │           └── recurring/     # Recurring expenses
│   ├── actions/                 # Server actions (mutations)
│   └── auth/callback/           # Supabase auth callback
├── components/
│   ├── layout/Sidebar.tsx
│   └── ui/                      # Button, Input, Avatar
├── lib/
│   ├── supabase/                # Browser + server clients
│   ├── balance.ts               # Debt calculation & simplification
│   └── utils.ts                 # Formatting helpers
├── types/index.ts               # Shared TypeScript types
└── proxy.ts                     # Auth proxy (Next.js 16)
supabase/
└── schema.sql                   # Full DB schema + RLS policies
```

## Deployment

### Vercel (recommended)

```bash
npm i -g vercel
vercel
```

Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables in the Vercel dashboard.

### Other platforms

Any platform that supports Node.js 18+ works. Set the same two env vars and run:

```bash
npm run build
npm start
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
