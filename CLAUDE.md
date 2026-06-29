# Splitr

A Splitwise alternative built with Next.js 16, Supabase, and Tailwind CSS.

## Stack

- **Framework**: Next.js 16.2 (App Router, React 19)
- **Database / Auth**: Supabase (PostgreSQL + Row Level Security)
- **Styling**: Tailwind CSS v4
- **Language**: TypeScript

## Project Structure

```
src/
  app/
    (auth)/              # Login & signup pages (no sidebar)
    (app)/               # Main app shell (requires auth)
      dashboard/         # Groups overview + net balance
      groups/
        new/             # Create group
        [id]/            # Group detail: expenses, members, debts
          expenses/new/  # Add expense (equal/exact/%/shares split)
          settle/        # Settle up between members
          activity/      # Timeline of group events
          recurring/     # Recurring expense management
    auth/callback/       # Supabase OAuth callback
    actions/             # Server actions: groups, expenses, settlements, recurring
  lib/
    supabase/client.ts   # Browser Supabase client
    supabase/server.ts   # Server Supabase client (cookies)
    balance.ts           # Balance calculation & debt simplification
    utils.ts             # formatCurrency, formatDate, cn, etc.
  types/index.ts         # All shared TypeScript types
  components/
    ui/                  # Button, Input, Avatar
    layout/Sidebar.tsx   # App sidebar (groups nav + user)
  proxy.ts               # Auth middleware (Next.js 16 "proxy")
supabase/
  schema.sql             # Full DB schema + RLS policies
```

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Run the schema

In the Supabase SQL Editor, run the contents of `supabase/schema.sql`.

### 3. Configure env vars

Copy `.env.local` and fill in your project credentials:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Both values are found in **Supabase Dashboard → Settings → API**.

### 4. Run locally

```bash
npm run dev
```

Open http://localhost:3000. You'll be redirected to `/login`.

## Key Features

- **Auth**: Email + password via Supabase Auth. Profile auto-created on signup via DB trigger.
- **Groups**: Create groups with currency, invite members by email.
- **Expenses**: Add expenses with 4 split modes: equal, exact amount, percentage, shares.
- **Balances**: Real-time debt calculation with debt simplification (minimizes transactions).
- **Settle up**: Record payments, with quick-settle buttons pre-filled from current debts.
- **Activity feed**: Full audit trail of all group events.
- **Recurring expenses**: Define daily/weekly/monthly/yearly recurring expenses, toggle active/paused.

## Dev Commands

```bash
npm run dev    # Start dev server
npm run build  # Production build
npm run lint   # ESLint
```

# Pending Changes

[x] Getting NEXT_REDIRECT message when the group is created.
[] User should receive invite in their portal before they are added to the group
[] Users can add expenses with each other as well, not mandatory to create group
[] Separate activity tab for all users that lists activity
[] Activity can be filtered by date (from -> to), type of expense, group, friends, cost (from -> to), paid/settled