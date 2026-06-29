import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PlusCircle, Users, TrendingUp, TrendingDown } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { calculateBalances, simplifyDebts } from '@/lib/balance'
import { formatCurrency } from '@/lib/utils'
import type { Expense, Settlement, Profile } from '@/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: memberships } = await supabase
    .from('group_members')
    .select(`
      group_id,
      role,
      groups (id, name, currency, created_at)
    `)
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false })

  const groups = (memberships ?? []).map(m => m.groups).filter(Boolean).flat()

  // Compute net balance across all groups
  const allGroupIds = groups.map(g => (g as { id: string }).id)

  let totalOwed = 0
  let totalOwing = 0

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
        .select('user_id, profile:profiles(*)')
        .in('group_id', allGroupIds),
    ])

    const profileMap = new Map<string, Profile>()
    for (const m of allMembers ?? []) {
      if (m.profile) profileMap.set(m.user_id, m.profile as unknown as Profile)
    }

    const balances = calculateBalances(
      (expenses ?? []) as unknown as Expense[],
      (settlements ?? []) as unknown as Settlement[]
    )

    const debts = simplifyDebts(balances, profileMap)

    for (const debt of debts) {
      if (debt.to_user_id === user.id) totalOwed += debt.amount
      if (debt.from_user_id === user.id) totalOwing += debt.amount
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
        <Link
          href="/groups/new"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          New group
        </Link>
      </div>

      {/* Balance summary */}
      {allGroupIds.length > 0 && (
        <div className="mb-8 grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              You are owed
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatCurrency(totalOwed)}
            </p>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
              <TrendingDown className="h-4 w-4 text-red-500" />
              You owe
            </div>
            <p className="mt-2 text-2xl font-bold text-red-600">
              {formatCurrency(totalOwing)}
            </p>
          </div>
        </div>
      )}

      {/* Groups */}
      {groups.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white py-16 text-center">
          <Users className="mx-auto mb-4 h-12 w-12 text-gray-300" />
          <h2 className="text-lg font-semibold text-gray-700">No groups yet</h2>
          <p className="mt-1 text-sm text-gray-400">
            Create a group to start splitting expenses with friends.
          </p>
          <Link
            href="/groups/new"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            Create your first group
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map(group => {
            const g = group as { id: string; name: string; currency: string }
            return (
              <Link
                key={g.id}
                href={`/groups/${g.id}`}
                className="group rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100 hover:shadow-md hover:ring-emerald-200 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-bold text-lg">
                    {g.name[0].toUpperCase()}
                  </div>
                </div>
                <h3 className="mt-3 font-semibold text-gray-900 group-hover:text-emerald-700 transition-colors">
                  {g.name}
                </h3>
                <p className="mt-0.5 text-xs text-gray-400">{g.currency}</p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
