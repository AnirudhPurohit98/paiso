import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PlusCircle, Users, TrendingUp, TrendingDown, UserPlus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { calculateBalances, simplifyDebts } from '@/lib/balance'
import { formatCurrency } from '@/lib/utils'
import Avatar from '@/components/ui/Avatar'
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

  if (allGroupIds.length > 0) {
    const [{ data: expenses }, { data: settlements }, { data: allMembers }] = await Promise.all([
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

    const profileMap = new Map<string, Profile>()
    for (const m of allMembers ?? []) {
      if (m.profile) profileMap.set(m.user_id, m.profile as unknown as Profile)
    }

    const allExpenses = (expenses ?? []) as unknown as Expense[]
    const allSettlements = (settlements ?? []) as unknown as Settlement[]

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

      // Find the friend in this direct group
      const friendMember = (allMembers ?? []).find(m => m.group_id === directGroupId && m.user_id !== user.id)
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
