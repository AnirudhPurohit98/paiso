import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatRelativeDate, formatCurrency } from '@/lib/utils'
import Avatar from '@/components/ui/Avatar'
import type { Activity, GroupMember } from '@/types'

function activityDescription(activity: Activity, currentUserId: string): string {
  const who =
    activity.user_id === currentUserId
      ? 'You'
      : activity.profile?.full_name || activity.profile?.email || 'Someone'

  const meta = activity.metadata as Record<string, string | number>

  switch (activity.activity_type) {
    case 'expense_added':
      return `${who} added "${meta.title}" for ${formatCurrency(Number(meta.amount))}`
    case 'expense_updated':
      return `${who} updated "${meta.title}"`
    case 'expense_deleted':
      return `${who} deleted "${meta.title}"`
    case 'settlement_added':
      return `${who} recorded a payment of ${formatCurrency(Number(meta.amount))}`
    case 'member_added':
      return `${who} added ${meta.email} to the group`
    case 'group_created':
      return `${who} created this group`
    case 'recurring_added':
      return `${who} set up recurring expense "${meta.title}"`
    default:
      return `${who} did something`
  }
}

const typeColors: Record<string, string> = {
  expense_added: 'bg-emerald-50 text-emerald-600',
  expense_deleted: 'bg-red-50 text-red-500',
  settlement_added: 'bg-blue-50 text-blue-600',
  member_added: 'bg-purple-50 text-purple-600',
  group_created: 'bg-amber-50 text-amber-600',
  recurring_added: 'bg-indigo-50 text-indigo-600',
  expense_updated: 'bg-gray-50 text-gray-500',
}

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: memberRows }, { data: activityRows }] = await Promise.all([
    supabase.from('groups').select('id, name').eq('id', id).single(),
    supabase.from('group_members').select('user_id').eq('group_id', id),
    supabase
      .from('activity_log')
      .select('*, profile:profiles(*)')
      .eq('group_id', id)
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  if (!group) notFound()

  const members = (memberRows ?? []) as unknown as GroupMember[]
  if (!members.some(m => m.user_id === user.id)) notFound()

  const activities = (activityRows ?? []) as unknown as Activity[]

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
            className="border-b-2 border-emerald-600 px-4 py-2 text-sm font-medium text-emerald-600"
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

      {activities.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
          <p className="text-sm text-gray-400">No activity yet in this group.</p>
        </div>
      ) : (
        <ol className="relative ml-4 border-l border-gray-200">
          {activities.map(activity => (
            <li key={activity.id} className="mb-6 ml-6">
              <span
                className={`absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${
                  typeColors[activity.activity_type] ?? 'bg-gray-50 text-gray-500'
                }`}
              >
                <span className="text-xs font-bold">
                  {activity.activity_type[0].toUpperCase()}
                </span>
              </span>

              <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={activity.profile?.full_name || activity.profile?.email || ''}
                    size="xs"
                  />
                  <div className="flex-1">
                    <p className="text-sm text-gray-800">
                      {activityDescription(activity, user.id)}
                    </p>
                    <time className="mt-1 text-xs text-gray-400">
                      {formatRelativeDate(activity.created_at)}
                    </time>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
