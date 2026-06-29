import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate } from '@/lib/utils'
import RecurringRow from './RecurringRow'
import NewRecurringForm from './NewRecurringForm'
import type { GroupMember, RecurringExpense } from '@/types'

export default async function RecurringPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: memberRows }, { data: recurringRows }] = await Promise.all([
    supabase.from('groups').select('id, name, currency').eq('id', id).single(),
    supabase.from('group_members').select('*, profile:profiles(*)').eq('group_id', id),
    supabase
      .from('recurring_expenses')
      .select('*, paid_by_profile:profiles!recurring_expenses_paid_by_fkey(*)')
      .eq('group_id', id)
      .order('created_at', { ascending: false }),
  ])

  if (!group) notFound()

  const members = (memberRows ?? []) as unknown as GroupMember[]
  if (!members.some(m => m.user_id === user.id)) notFound()

  const recurring = (recurringRows ?? []) as unknown as RecurringExpense[]

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>

        <div className="mt-5 flex gap-1 border-b border-gray-200">
          <Link
            href={`/groups/${id}`}
            className="border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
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
            className="border-b-2 border-emerald-600 px-4 py-2 text-sm font-medium text-emerald-600"
          >
            Recurring
          </Link>
        </div>
      </div>

      {/* List */}
      {recurring.length === 0 ? (
        <div className="mb-6 rounded-xl border-2 border-dashed border-gray-200 py-10 text-center">
          <p className="text-sm text-gray-400">No recurring expenses yet.</p>
        </div>
      ) : (
        <div className="mb-6 flex flex-col gap-3">
          {recurring.map(r => (
            <RecurringRow key={r.id} recurring={r} groupId={id} currency={group.currency} />
          ))}
        </div>
      )}

      {/* Add new */}
      <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Add recurring expense</h2>
        <NewRecurringForm groupId={id} currency={group.currency} members={members} currentUserId={user.id} />
      </div>
    </div>
  )
}
