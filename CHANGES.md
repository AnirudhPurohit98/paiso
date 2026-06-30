# Paiso — CHANGES.md

> Always update this file when you start, finish, or discover a task.
> Format: `[ ]` pending · `[~]` in progress · `[x]` done

---

## 🐛 Bugs

- [x] `NEXT_REDIRECT` surfacing as an error when group is created
  - **Fix**: `redirect()` must be called outside `try/catch`, or `NEXT_REDIRECT` must be re-thrown if caught inside one. See CLAUDE.md for the correct pattern.

- [ ] (add new bugs here as you find them)

---

## 🚧 In Progress

_(move items here when you start working on them)_

---

## 📋 Pending Features

### Expense categories
- [x] **Expense category field** — every expense must have a category, used for filtering across dashboard and activity
  - Add `category` column to `expenses` table (enum or text): `food`, `travel`, `transport`, `groceries`, `entertainment`, `utilities`, `rent`, `health`, `shopping`, `other`
  - Required field on the "Add expense" form — dropdown or icon-grid picker, similar pattern to how split mode is selected
  - Each category has an emoji/icon (🍽️ food, ✈️ travel, 🚗 transport, 🛒 groceries, 🎬 entertainment, ⚡ utilities, 🏠 rent, 💊 health, 🛍️ shopping, 📦 other)
  - Show the category icon next to every expense row — in group expense lists, friend expense lists, and activity feed
  - This is a dependency for "Dashboard charts" (category breakdown chart) and "Activity filters" (filter by type) below — build this first, then update the activity filter "Type" dropdown to use these categories

### Dashboard
- [ ] **Net balance summary** — total you are owed + total you owe across all groups and friend expenses combined
- [ ] **Dashboard charts** — visual overview of spending
  - Expenses breakdown by category (pie/donut chart) — uses the `category` field from expenses
  - Money in vs money out (bar chart)
  - Activity chart — number of transactions over time
  - Monthly spend trend chart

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