import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { calculateBalances, simplifyDebts } from '@/lib/balance'
import SettleForm from './SettleForm'
import type { Expense, Settlement, GroupMember, Profile } from '@/types'

export default async function SettlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: memberRows }, { data: expenseRows }, { data: settlementRows }] =
    await Promise.all([
      supabase.from('groups').select('id, name, currency').eq('id', id).single(),
      supabase.from('group_members').select('*, profile:profiles(*)').eq('group_id', id),
      supabase
        .from('expenses')
        .select('*, splits:expense_splits(*), paid_by_profile:profiles!expenses_paid_by_fkey(*)')
        .eq('group_id', id),
      supabase
        .from('settlements')
        .select('*, paid_by_profile:profiles!settlements_paid_by_fkey(*), paid_to_profile:profiles!settlements_paid_to_fkey(*)')
        .eq('group_id', id),
    ])

  if (!group) notFound()

  const members = (memberRows ?? []) as unknown as GroupMember[]
  if (!members.some(m => m.user_id === user.id)) notFound()

  const expenses = (expenseRows ?? []) as unknown as Expense[]
  const settlements = (settlementRows ?? []) as unknown as Settlement[]

  const profileMap = new Map<string, Profile>()
  for (const m of members) profileMap.set(m.user_id, m.profile)

  const balances = calculateBalances(expenses, settlements)
  const debts = simplifyDebts(balances, profileMap)

  return (
    <div className="mx-auto max-w-lg px-6 py-8">
      <Link
        href={`/groups/${id}`}
        className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {group.name}
      </Link>

      <h1 className="mb-6 text-2xl font-bold text-gray-900">Settle up</h1>

      {debts.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
          <p className="text-lg font-medium text-gray-500">All settled up!</p>
          <p className="mt-1 text-sm text-gray-400">No outstanding balances in this group.</p>
        </div>
      ) : (
        <div className="mb-8 flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-gray-600">Outstanding balances</h2>
          {debts.map((debt, i) => (
            <div key={i} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
              <div className="text-sm text-gray-700">
                <span className="font-medium">
                  {debt.from_user_id === user.id ? 'You' : debt.from_profile?.full_name || debt.from_profile?.email}
                </span>
                {' '}owe{debt.from_user_id === user.id ? '' : 's'}{' '}
                <span className="font-medium">
                  {debt.to_user_id === user.id ? 'you' : debt.to_profile?.full_name || debt.to_profile?.email}
                </span>
              </div>
              <span className="font-semibold text-gray-900">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: group.currency }).format(debt.amount)}
              </span>
            </div>
          ))}
        </div>
      )}

      <SettleForm
        groupId={id}
        currency={group.currency}
        members={members}
        currentUserId={user.id}
        suggestedDebts={debts}
      />
    </div>
  )
}
