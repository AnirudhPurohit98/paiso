# Paiso — CHANGES.md

> Always update this file when you start, finish, or discover a task.
> Format: `[ ]` pending · `[~]` in progress · `[x]` done

---

## 🐛 Bugs

- [x] `NEXT_REDIRECT` surfacing as an error when group is created
  - **Fix**: `redirect()` must be called outside `try/catch`, or `NEXT_REDIRECT` must be re-thrown if caught inside one. See CLAUDE.md for the correct pattern.

- [x] Pie chart category colors are too similar — fixed with distinct per-category colors baked into `CATEGORIES` in `lib/categories.ts`

- [x] Dashboard chart UX issues — monthly bar→line, bar labels on friends/groups, removed in-slice emojis, gray→green for settled

- [ ] (add new bugs here as you find them)

---

## 🚧 In Progress

_(move items here when you start working on them)_

---

## 📋 Pending Features

_(none currently — add new feature requests here)_

---

## ✅ Done

- [x] Project scaffolded — Next.js 16.2, Supabase, Tailwind v4, TypeScript
- [x] Auth — email/password login + signup via Supabase Auth
- [x] Profile auto-created on signup via DB trigger
- [x] Middleware protecting all `(app)/` routes
- [x] Groups — create group with name and currency
- [x] Expenses — 4 split modes: equal, exact, percentage, shares
- [x] Balance calculation + debt simplification
- [x] Settle up — record payments, quick-settle buttons
- [x] Per-group activity feed
- [x] Recurring expenses — daily/weekly/monthly/yearly, active/paused toggle
- [x] CLAUDE.md and CHANGES.md set up
- [x] Group invite flow — pending invite created when user is added to a group
  - `invites` table: `id, group_id, invited_by, invitee_email, invitee_id, status, created_at`
  - RLS: invitee, inviter, and group members can see invites; only invitee can accept/decline
- [x] Pending invites section on dashboard — accept/decline cards
- [x] Direct friend expenses — virtual 2-person group with `type='direct'`
  - `/friends/new` — add first expense with a friend
  - `/friends/[userId]` — view all expenses + balance with that friend
  - `/friends/[userId]/expenses/new` — full split-mode expense form
  - `/friends/[userId]/settle` — settle up between two people
  - Dashboard "With friends" section shows each friend + balance
- [x] Friend detail view — clicking a friend shows full breakdown by group + direct expenses with net balance and settle up CTA
- [x] Friends tab in left sidebar alongside groups
- [x] Rebrand — migrated Splitr → Paiso (name, theme colors, logo, metadata, README, GitHub repo)
- [x] Notifications tab — group invites moved here from dashboard, accept/decline flow
- [x] Global activity tab — added to sidebar, chronological feed of all events across groups and friend expenses
- [x] Activity filters — date range, type, group, friend, cost range, status
- [x] Expense category field — category column on expenses, required on add-expense form, icon shown everywhere
- [x] Net balance summary on dashboard
- [x] Dashboard charts — category pie/donut chart, monthly activity bar chart (spent vs lent, last 6 months)
- [x] More chart distributions — top 5 friends (horizontal bar), top 5 groups (horizontal bar), settled vs pending donut