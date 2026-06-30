import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PlusCircle, Users, TrendingUp, TrendingDown, UserPlus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { calculateBalances, simplifyDebts } from '@/lib/balance'
import { formatCurrency } from '@/lib/utils'
import { CATEGORIES } from '@/lib/categories'
import Avatar from '@/components/ui/Avatar'
import DashboardCharts from './DashboardCharts'
import type { Expense, Settlement, Profile } from '@/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: memberships }] = await Promise.all([
    supabase
      .from('group_members')
      .select('group_id, role, groups(id, name, currency, type, created_at)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false }),
  ])

  const allGroups = (memberships ?? []).map(m => m.groups).filter(Boolean).flat() as any[]
  const regularGroups = allGroups.filter(g => g.type !== 'direct')
  const directGroupIds = allGroups.filter(g => g.type === 'direct').map(g => g.id)
  const allGroupIds = allGroups.map(g => g.id)

  let totalOwed = 0
  let totalOwing = 0
  type FriendEntry = { userId: string; profile: Profile; balance: number; currency: string }
  const friendEntries: FriendEntry[] = []
  let allExpenses: Expense[] = []
  let allSettlements: Settlement[] = []
  let allMembers: any[] = []

  if (allGroupIds.length > 0) {
    const [{ data: expenses }, { data: settlements }, { data: members }] = await Promise.all([
      supabase
        .from('expenses')
        .select('*, splits:expense_splits(*), paid_by_profile:profiles!expenses_paid_by_fkey(*)')
        .in('group_id', allGroupIds),
      supabase
        .from('settlements')
        .select('*, paid_by_profile:profiles!settlements_paid_by_fkey(*), paid_to_profile:profiles!settlements_paid_to_fkey(*)')
        .in('group_id', allGroupIds),
      supabase
        .from('group_members')
        .select('user_id, group_id, profile:profiles(*)')
        .in('group_id', allGroupIds),
    ])

    allExpenses = (expenses ?? []) as unknown as Expense[]
    allSettlements = (settlements ?? []) as unknown as Settlement[]
    allMembers = members ?? []

    const profileMap = new Map<string, Profile>()
    for (const m of allMembers) {
      if (m.profile) profileMap.set(m.user_id, m.profile as unknown as Profile)
    }

    const balances = calculateBalances(allExpenses, allSettlements)
    const debts = simplifyDebts(balances, profileMap)

    for (const debt of debts) {
      if (debt.to_user_id === user.id) totalOwed += debt.amount
      if (debt.from_user_id === user.id) totalOwing += debt.amount
    }

    // Per-friend balances from direct groups
    for (const directGroupId of directGroupIds) {
      const groupExpenses = allExpenses.filter(e => e.group_id === directGroupId)
      const groupSettlements = allSettlements.filter(s => s.group_id === directGroupId)
      const groupBalances = calculateBalances(groupExpenses, groupSettlements)
      const myBalance = groupBalances.get(user.id) ?? 0

      const friendMember = allMembers.find(m => m.group_id === directGroupId && m.user_id !== user.id)
      const directGroup = allGroups.find(g => g.id === directGroupId)

      if (friendMember?.profile) {
        friendEntries.push({
          userId: friendMember.user_id,
          profile: friendMember.profile as unknown as Profile,
          balance: myBalance,
          currency: directGroup?.currency ?? 'USD',
        })
      }
    }
  }

  // --- Chart data (all computed from already-fetched allExpenses / allMembers) ---

  // Category breakdown: user's share per category
  const categoryTotals: Record<string, number> = {}
  for (const exp of allExpenses) {
    const myShare = Number((exp.splits as any[]).find((s: any) => s.user_id === user.id)?.amount ?? 0)
    const cat = (exp as any).category ?? 'other'
    categoryTotals[cat] = (categoryTotals[cat] ?? 0) + myShare
  }
  const categoryData = CATEGORIES
    .map(c => ({ category: c.value, total: Math.round((categoryTotals[c.value] ?? 0) * 100) / 100 }))
    .filter(d => d.total > 0)
    .sort((a, b) => b.total - a.total)

  // Monthly trend: last 6 months
  const now = new Date()
  const months: { key: string; label: string }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleString('default', { month: 'short' })
    months.push({ key, label })
  }
  const monthlyMap: Record<string, { spent: number; received: number }> = {}
  for (const m of months) monthlyMap[m.key] = { spent: 0, received: 0 }
  const sixMonthsAgoKey = months[0].key
  for (const exp of allExpenses) {
    const month = (exp.date as string).slice(0, 7)
    if (!monthlyMap[month] || month < sixMonthsAgoKey) continue
    const myShare = Number((exp.splits as any[]).find((s: any) => s.user_id === user.id)?.amount ?? 0)
    monthlyMap[month].spent += myShare
    if (exp.paid_by === user.id) monthlyMap[month].received += Number(exp.amount) - myShare
  }
  const monthlyData = months.map(m => ({
    month: m.key,
    label: m.label,
    spent:    Math.round(monthlyMap[m.key].spent    * 100) / 100,
    received: Math.round(monthlyMap[m.key].received * 100) / 100,
  }))

  // Top 5 friends by total shared expense (user's share)
  const friendTotalsMap: Record<string, number> = {}
  for (const directGroupId of directGroupIds) {
    const friendMember = allMembers.find(m => m.group_id === directGroupId && m.user_id !== user.id)
    if (!friendMember) continue
    for (const exp of allExpenses.filter(e => e.group_id === directGroupId)) {
      const myShare = Number((exp.splits as any[]).find((s: any) => s.user_id === user.id)?.amount ?? 0)
      friendTotalsMap[friendMember.user_id] = (friendTotalsMap[friendMember.user_id] ?? 0) + myShare
    }
  }
  const topFriends = Object.entries(friendTotalsMap)
    .map(([userId, total]) => {
      const m = allMembers.find(m => m.user_id === userId)
      const p = m?.profile as any
      const name = p?.full_name?.split(' ')[0] || p?.email?.split('@')[0] || 'Friend'
      return { name, total: Math.round(total * 100) / 100, id: userId }
    })
    .filter(d => d.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)

  // Top 5 groups by total shared expense (user's share)
  const groupTotalsMap: Record<string, number> = {}
  for (const exp of allExpenses) {
    if (!regularGroups.find(g => g.id === exp.group_id)) continue
    const myShare = Number((exp.splits as any[]).find((s: any) => s.user_id === user.id)?.amount ?? 0)
    groupTotalsMap[exp.group_id] = (groupTotalsMap[exp.group_id] ?? 0) + myShare
  }
  const topGroups = Object.entries(groupTotalsMap)
    .map(([groupId, total]) => {
      const g = regularGroups.find(g => g.id === groupId)
      return { name: g?.name ?? 'Group', total: Math.round(total * 100) / 100, id: groupId }
    })
    .filter(d => d.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)

  // Settled vs pending: of everything you've spent, what's been cleared vs still owed
  let totalMyShare = 0
  for (const exp of allExpenses) {
    totalMyShare += Number((exp.splits as any[]).find((s: any) => s.user_id === user.id)?.amount ?? 0)
  }
  const settled = Math.max(0, totalMyShare - totalOwing)
  const balanceData = [
    { name: 'Settled', value: Math.round(settled * 100) / 100 },
    { name: 'You owe', value: Math.round(totalOwing * 100) / 100 },
  ]

  // Primary currency (most common across groups)
  const currencyCounts: Record<string, number> = {}
  for (const g of allGroups) currencyCounts[g.currency] = (currencyCounts[g.currency] ?? 0) + 1
  const primaryCurrency = Object.entries(currencyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'INR'

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">Your groups and balances at a glance</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/friends/new"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Friend expense
          </Link>
          <Link
            href="/groups/new"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            New group
          </Link>
        </div>
      </div>

      {/* Balance summary */}
      {allGroupIds.length > 0 && (
        <div className="mb-8 grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
              <TrendingUp className="h-4 w-4 text-green-500" />
              You are owed
            </div>
            <p className="mt-2 text-2xl font-bold text-green-600">{formatCurrency(totalOwed)}</p>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
              <TrendingDown className="h-4 w-4 text-red-500" />
              You owe
            </div>
            <p className="mt-2 text-2xl font-bold text-red-600">{formatCurrency(totalOwing)}</p>
          </div>
        </div>
      )}

      {/* Charts */}
      <DashboardCharts
        categoryData={categoryData}
        monthlyData={monthlyData}
        topFriends={topFriends}
        topGroups={topGroups}
        balanceData={balanceData}
        currency={primaryCurrency}
      />

      {/* With friends */}
      {friendEntries.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">With friends</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {friendEntries.map(entry => (
              <Link
                key={entry.userId}
                href={`/friends/${entry.userId}`}
                className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100 hover:shadow-md hover:ring-orange-200 transition-all"
              >
                <Avatar name={entry.profile.full_name || entry.profile.email} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-gray-900">
                    {entry.profile.full_name || entry.profile.email}
                  </p>
                  {Math.abs(entry.balance) > 0.005 && (
                    <p className={`text-xs font-medium ${entry.balance > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {entry.balance > 0
                        ? `owes you ${formatCurrency(entry.balance, entry.currency)}`
                        : `you owe ${formatCurrency(-entry.balance, entry.currency)}`}
                    </p>
                  )}
                  {Math.abs(entry.balance) <= 0.005 && (
                    <p className="text-xs text-gray-400">all settled</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Groups */}
      <div>
        {regularGroups.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white py-16 text-center">
            <Users className="mx-auto mb-4 h-12 w-12 text-gray-300" />
            <h2 className="text-lg font-semibold text-gray-700">No groups yet</h2>
            <p className="mt-1 text-sm text-gray-400">
              Create a group to start splitting expenses with friends.
            </p>
            <Link
              href="/groups/new"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              Create your first group
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {regularGroups.map(g => (
              <Link
                key={g.id}
                href={`/groups/${g.id}`}
                className="group rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100 hover:shadow-md hover:ring-orange-200 transition-all"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 font-bold text-lg">
                  {g.name[0].toUpperCase()}
                </div>
                <h3 className="mt-3 font-semibold text-gray-900 group-hover:text-orange-700 transition-colors">
                  {g.name}
                </h3>
                <p className="mt-0.5 text-xs text-gray-400">{g.currency}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
