import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { PlusCircle, ArrowLeftRight, Users, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { calculateBalances, simplifyDebts } from '@/lib/balance'
import { formatCurrency, formatDate, formatRelativeDate } from '@/lib/utils'
import Avatar from '@/components/ui/Avatar'
import DeleteExpenseButton from './DeleteExpenseButton'
import AddMemberForm from './AddMemberForm'
import { CATEGORY_MAP } from '@/lib/categories'
import type { Expense, Settlement, Profile, GroupMember } from '@/types'

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: memberRows }, { data: expenseRows }, { data: settlementRows }, { data: pendingInviteRows }] =
    await Promise.all([
      supabase.from('groups').select('*').eq('id', id).single(),
      supabase
        .from('group_members')
        .select('*, profile:profiles(*)')
        .eq('group_id', id),
      supabase
        .from('expenses')
        .select('*, splits:expense_splits(*, profile:profiles(*)), paid_by_profile:profiles!expenses_paid_by_fkey(*)')
        .eq('group_id', id)
        .order('date', { ascending: false }),
      supabase
        .from('settlements')
        .select('*, paid_by_profile:profiles!settlements_paid_by_fkey(*), paid_to_profile:profiles!settlements_paid_to_fkey(*)')
        .eq('group_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('invites')
        .select('id, invitee_email')
        .eq('group_id', id)
        .eq('status', 'pending'),
    ])

  if (!group) notFound()

  const members = (memberRows ?? []) as unknown as GroupMember[]
  const expenses = (expenseRows ?? []) as unknown as Expense[]
  const settlements = (settlementRows ?? []) as unknown as Settlement[]

  const isMember = members.some(m => m.user_id === user.id)
  if (!isMember) notFound()

  const profileMap = new Map<string, Profile>()
  for (const m of members) profileMap.set(m.user_id, m.profile)

  const balances = calculateBalances(expenses, settlements)
  const debts = simplifyDebts(balances, profileMap)

  const myDebt = balances.get(user.id) ?? 0

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
            {group.description && (
              <p className="mt-1 text-sm text-gray-500">{group.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Link
              href={`/groups/${id}/settle`}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4" />
              Settle up
            </Link>
            <Link
              href={`/groups/${id}/expenses/new`}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              Add expense
            </Link>
          </div>
        </div>

        {/* Tab bar */}
        <div className="mt-5 flex gap-1 border-b border-gray-200">
          <Link
            href={`/groups/${id}`}
            className="border-b-2 border-orange-600 px-4 py-2 text-sm font-medium text-orange-600"
          >
            Expenses
          </Link>
          <Link
            href={`/groups/${id}/activity`}
            className="border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
          >
            Activity
          </Link>
          <Link
            href={`/groups/${id}/recurring`}
            className="border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
          >
            Recurring
          </Link>
        </div>
      </div>

      {/* My balance */}
      {Math.abs(myDebt) > 0.005 && (
        <div
          className={`mb-6 rounded-xl p-4 ${
            myDebt > 0 ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}
        >
          <p className="text-sm font-medium">
            {myDebt > 0
              ? `You are owed ${formatCurrency(myDebt, group.currency)} in this group`
              : `You owe ${formatCurrency(-myDebt, group.currency)} in this group`}
          </p>
        </div>
      )}

      {/* Debts */}
      {debts.length > 0 && (
        <div className="mb-6 rounded-xl bg-white shadow-sm ring-1 ring-gray-100">
          <div className="border-b border-gray-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-gray-700">Balances</h2>
          </div>
          <ul className="divide-y divide-gray-50">
            {debts.map((debt, i) => (
              <li key={i} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  <Avatar name={debt.from_profile?.full_name || debt.from_profile?.email || ''} size="xs" />
                  <span className="text-sm text-gray-700">
                    {debt.from_user_id === user.id ? 'You' : debt.from_profile?.full_name || debt.from_profile?.email}
                  </span>
                  <span className="text-xs text-gray-400">owes</span>
                  <Avatar name={debt.to_profile?.full_name || debt.to_profile?.email || ''} size="xs" />
                  <span className="text-sm text-gray-700">
                    {debt.to_user_id === user.id ? 'you' : debt.to_profile?.full_name || debt.to_profile?.email}
                  </span>
                </div>
                <span className="font-semibold text-gray-900">
                  {formatCurrency(debt.amount, group.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Members */}
      <div className="mb-6 rounded-xl bg-white shadow-sm ring-1 ring-gray-100">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <Users className="h-4 w-4" />
            Members ({members.length})
          </h2>
        </div>
        <ul className="divide-y divide-gray-50">
          {members.map(m => (
            <li key={m.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={m.profile?.full_name || m.profile?.email || ''} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">
                  {m.profile?.full_name || m.profile?.email}
                  {m.user_id === user.id && (
                    <span className="ml-2 text-xs text-gray-400">(you)</span>
                  )}
                </p>
                <p className="truncate text-xs text-gray-400">{m.profile?.email}</p>
              </div>
              {m.role === 'admin' && (
                <span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">
                  admin
                </span>
              )}
            </li>
          ))}
        </ul>
        <div className="border-t border-gray-100 px-4 py-3">
          <AddMemberForm groupId={id} pendingInvites={pendingInviteRows ?? []} />
        </div>
      </div>

      {/* Expenses */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Expenses</h2>
        {expenses.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
            <p className="text-sm text-gray-400">No expenses yet.</p>
            <Link
              href={`/groups/${id}/expenses/new`}
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:text-orange-700"
            >
              <PlusCircle className="h-4 w-4" />
              Add first expense
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {expenses.map(expense => {
              const myShare = expense.splits.find(s => s.user_id === user.id)?.amount ?? 0
              const iPaid = expense.paid_by === user.id
              const netForMe = iPaid ? expense.amount - myShare : -myShare

              return (
                <li
                  key={expense.id}
                  className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base leading-none" title={CATEGORY_MAP[expense.category]?.label}>
                          {CATEGORY_MAP[expense.category]?.emoji ?? '📦'}
                        </span>
                        <p className="font-medium text-gray-900">{expense.title}</p>
                        {expense.is_recurring && (
                          <span className="rounded-full bg-purple-50 px-2 py-0.5 text-xs text-purple-600">
                            recurring
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {formatDate(expense.date)} ·{' '}
                        Paid by{' '}
                        {iPaid
                          ? 'you'
                          : expense.paid_by_profile?.full_name || expense.paid_by_profile?.email}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {formatCurrency(expense.amount, expense.currency)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          netForMe > 0
                            ? 'text-green-600'
                            : netForMe < 0
                            ? 'text-red-500'
                            : 'text-gray-400'
                        }`}
                      >
                        {netForMe > 0
                          ? `+${formatCurrency(netForMe, expense.currency)}`
                          : netForMe < 0
                          ? formatCurrency(netForMe, expense.currency)
                          : 'not involved'}
                      </p>
                    </div>
                    <DeleteExpenseButton expenseId={expense.id} groupId={id} />
                  </div>

                  {/* Splits */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {expense.splits.map(split => (
                      <span
                        key={split.id}
                        className="inline-flex items-center gap-1 rounded-full bg-gray-50 px-2 py-1 text-xs text-gray-500"
                      >
                        <Avatar
                          name={split.profile?.full_name || split.profile?.email || ''}
                          size="xs"
                        />
                        {split.profile?.full_name?.split(' ')[0] || split.profile?.email?.split('@')[0]}:{' '}
                        {formatCurrency(split.amount, expense.currency)}
                      </span>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
