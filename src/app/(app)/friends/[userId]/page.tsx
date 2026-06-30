import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { PlusCircle, ArrowLeftRight, ArrowLeft, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate } from '@/lib/utils'
import Avatar from '@/components/ui/Avatar'
import DeleteExpenseButton from '@/app/(app)/groups/[id]/DeleteExpenseButton'
import { CATEGORY_MAP } from '@/lib/categories'
import type { Expense, Settlement, Profile } from '@/types'

// Computes how much `friendId` owes `userId` across the given expenses + settlements.
// Positive = friend owes user. Negative = user owes friend.
function bilateralBalance(
  expenses: Expense[],
  settlements: Settlement[],
  userId: string,
  friendId: string,
): number {
  let balance = 0

  for (const expense of expenses) {
    const friendShare = expense.splits.find(s => s.user_id === friendId)?.amount ?? 0
    const myShare = expense.splits.find(s => s.user_id === userId)?.amount ?? 0

    if (expense.paid_by === userId && friendShare > 0) balance += friendShare
    else if (expense.paid_by === friendId && myShare > 0) balance -= myShare
  }

  for (const s of settlements) {
    if (s.paid_by === userId && s.paid_to === friendId) balance -= s.amount
    else if (s.paid_by === friendId && s.paid_to === userId) balance += s.amount
  }

  return Math.round(balance * 100) / 100
}

function isRelevant(expense: Expense, userId: string, friendId: string) {
  return (
    expense.paid_by === userId ||
    expense.paid_by === friendId ||
    expense.splits.some(s => s.user_id === userId) ||
    expense.splits.some(s => s.user_id === friendId)
  )
}

export default async function FriendPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId: friendId } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  if (friendId === user.id) notFound()

  const [{ data: friend }, { data: currentProfile }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', friendId).single(),
    supabase.from('profiles').select('*').eq('id', user.id).single(),
  ])

  if (!friend) notFound()

  // All groups where current user is a member
  const { data: myMemberships } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)

  const myGroupIds = (myMemberships ?? []).map(m => m.group_id)

  if (myGroupIds.length === 0) {
    return <EmptyState friendId={friendId} friend={friend} />
  }

  // Groups shared with friend
  const { data: sharedRows } = await supabase
    .from('group_members')
    .select('group_id, groups!inner(id, name, currency, type)')
    .eq('user_id', friendId)
    .in('group_id', myGroupIds)

  const sharedGroupIds = (sharedRows ?? []).map(r => r.group_id)

  type SharedGroup = { id: string; name: string; currency: string; type: string }
  const sharedGroups = (sharedRows ?? [])
    .map(r => r.groups as unknown as SharedGroup)
    .filter(Boolean)

  const directGroup = sharedGroups.find(g => g.type === 'direct') ?? null
  const regularGroups = sharedGroups.filter(g => g.type === 'group')

  if (sharedGroupIds.length === 0) {
    return <EmptyState friendId={friendId} friend={friend} />
  }

  // Fetch all expenses, settlements, and members across all shared contexts
  const [{ data: expenseRows }, { data: settlementRows }] = await Promise.all([
    supabase
      .from('expenses')
      .select('*, splits:expense_splits(*, profile:profiles(*)), paid_by_profile:profiles!expenses_paid_by_fkey(*)')
      .in('group_id', sharedGroupIds)
      .order('date', { ascending: false }),
    supabase
      .from('settlements')
      .select('*, paid_by_profile:profiles!settlements_paid_by_fkey(*), paid_to_profile:profiles!settlements_paid_to_fkey(*)')
      .in('group_id', sharedGroupIds),
  ])

  const allExpenses = (expenseRows ?? []) as unknown as Expense[]
  const allSettlements = (settlementRows ?? []) as unknown as Settlement[]

  // Overall bilateral balance across all shared contexts
  const overallBalance = bilateralBalance(allExpenses, allSettlements, user.id, friendId)

  // Per-group data
  const groupData = regularGroups.map(group => {
    const expenses = allExpenses.filter(e => e.group_id === group.id && isRelevant(e, user.id, friendId))
    const settlements = allSettlements.filter(s => s.group_id === group.id)
    const balance = bilateralBalance(expenses, allSettlements.filter(s => s.group_id === group.id), user.id, friendId)
    return { group, expenses, settlements, balance }
  })

  const directExpenses = directGroup
    ? allExpenses.filter(e => e.group_id === directGroup.id)
    : []
  const directSettlements = directGroup
    ? allSettlements.filter(s => s.group_id === directGroup.id)
    : []
  const directBalance = directGroup
    ? bilateralBalance(directExpenses, directSettlements, user.id, friendId)
    : 0

  const friendName = friend.full_name || friend.email

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={friendName} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{friendName}</h1>
            <p className="text-sm text-gray-400">{friend.email}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {directGroup && (
            <Link
              href={`/friends/${friendId}/settle`}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4" />
              Settle up
            </Link>
          )}
          <Link
            href={`/friends/${friendId}/expenses/new`}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            Add expense
          </Link>
        </div>
      </div>

      {/* Overall balance */}
      {Math.abs(overallBalance) > 0.005 && (
        <div className={`mb-6 rounded-xl p-4 ${overallBalance > 0 ? 'bg-green-50' : 'bg-red-50'}`}>
          <p className={`text-sm font-semibold ${overallBalance > 0 ? 'text-green-800' : 'text-red-800'}`}>
            {overallBalance > 0
              ? `${friendName} owes you ${formatCurrency(overallBalance)}`
              : `You owe ${friendName} ${formatCurrency(-overallBalance)}`}
          </p>
          <p className="mt-0.5 text-xs text-gray-400">across all shared expenses</p>
        </div>
      )}
      {Math.abs(overallBalance) <= 0.005 && (allExpenses.length > 0) && (
        <div className="mb-6 rounded-xl bg-gray-50 p-4">
          <p className="text-sm font-medium text-gray-600">You and {friendName} are all settled up.</p>
        </div>
      )}

      {/* Shared groups */}
      {groupData.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
            <Users className="h-4 w-4" />
            Shared groups
          </h2>
          <div className="flex flex-col gap-6">
            {groupData.map(({ group, expenses, balance }) => (
              <div key={group.id} className="rounded-xl bg-white shadow-sm ring-1 ring-gray-100">
                {/* Group header */}
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <Link
                    href={`/groups/${group.id}`}
                    className="font-semibold text-gray-900 hover:text-orange-700 transition-colors"
                  >
                    {group.name}
                  </Link>
                  {Math.abs(balance) > 0.005 ? (
                    <span className={`text-xs font-medium ${balance > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {balance > 0
                        ? `${friend.full_name?.split(' ')[0] || 'they'} owe you ${formatCurrency(balance, group.currency)}`
                        : `you owe ${formatCurrency(-balance, group.currency)}`}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">settled</span>
                  )}
                </div>

                {expenses.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-gray-400">No shared expenses in this group.</p>
                ) : (
                  <ul className="divide-y divide-gray-50">
                    {expenses.map(expense => {
                      const myShare = expense.splits.find(s => s.user_id === user.id)?.amount ?? 0
                      const iPaid = expense.paid_by === user.id
                      const netForMe = iPaid ? expense.amount - myShare : -myShare

                      return (
                        <li key={expense.id} className="flex items-center justify-between gap-4 px-4 py-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm leading-none">{CATEGORY_MAP[expense.category]?.emoji ?? '📦'}</span>
                              <p className="truncate text-sm font-medium text-gray-900">{expense.title}</p>
                            </div>
                            <p className="text-xs text-gray-400">
                              {formatDate(expense.date)} · paid by{' '}
                              {iPaid ? 'you' : expense.paid_by_profile?.full_name || expense.paid_by_profile?.email}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-800">
                              {formatCurrency(expense.amount, expense.currency)}
                            </p>
                            <p className={`text-xs font-medium ${
                              netForMe > 0.005 ? 'text-green-600'
                              : netForMe < -0.005 ? 'text-red-500'
                              : 'text-gray-400'
                            }`}>
                              {netForMe > 0.005
                                ? `you get back ${formatCurrency(netForMe, expense.currency)}`
                                : netForMe < -0.005
                                ? `your share ${formatCurrency(-netForMe, expense.currency)}`
                                : 'not involved'}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Direct expenses */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Direct expenses</h2>

        {directExpenses.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
            <p className="text-sm text-gray-400">No direct expenses yet.</p>
            <Link
              href="/friends/new"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:text-orange-700"
            >
              <PlusCircle className="h-4 w-4" />
              Add one
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {directExpenses.map(expense => {
              const myShare = expense.splits.find(s => s.user_id === user.id)?.amount ?? 0
              const iPaid = expense.paid_by === user.id
              const netForMe = iPaid ? expense.amount - myShare : -myShare

              return (
                <li key={expense.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base leading-none">{CATEGORY_MAP[expense.category]?.emoji ?? '📦'}</span>
                        <p className="font-medium text-gray-900">{expense.title}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {formatDate(expense.date)} · paid by{' '}
                        {iPaid ? 'you' : expense.paid_by_profile?.full_name || expense.paid_by_profile?.email}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {formatCurrency(expense.amount, expense.currency)}
                      </p>
                      <p className={`text-xs font-medium ${
                        netForMe > 0.005 ? 'text-green-600'
                        : netForMe < -0.005 ? 'text-red-500'
                        : 'text-gray-400'
                      }`}>
                        {netForMe > 0.005
                          ? `+${formatCurrency(netForMe, expense.currency)}`
                          : netForMe < -0.005
                          ? formatCurrency(netForMe, expense.currency)
                          : 'settled'}
                      </p>
                    </div>
                    {directGroup && (
                      <DeleteExpenseButton expenseId={expense.id} groupId={directGroup.id} />
                    )}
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

function EmptyState({ friendId, friend }: { friendId: string; friend: { full_name: string; email: string } }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={friend.full_name || friend.email} size="lg" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{friend.full_name || friend.email}</h1>
          <p className="text-sm text-gray-400">{friend.email}</p>
        </div>
      </div>
      <div className="rounded-xl border-2 border-dashed border-gray-200 py-16 text-center">
        <p className="text-sm text-gray-400">No shared expenses yet.</p>
        <Link
          href="/friends/new"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:text-orange-700"
        >
          <PlusCircle className="h-4 w-4" />
          Add a direct expense
        </Link>
      </div>
    </div>
  )
}
