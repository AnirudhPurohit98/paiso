'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import Avatar from '@/components/ui/Avatar'
import { formatRelativeDate, formatCurrency } from '@/lib/utils'

type ActivityRow = {
  id: string
  group_id: string
  user_id: string
  activity_type: string
  metadata: Record<string, unknown>
  created_at: string
  profile: { full_name: string; email: string } | null
  group: { id: string; name: string; type: string } | null
}

type GroupOption = { id: string; name: string }
type FriendEntry = { groupId: string; id: string; name: string }

interface Props {
  activities: ActivityRow[]
  userId: string
  groups: GroupOption[]
  friends: FriendEntry[]
  friendMap: Record<string, { id: string; name: string }>
}

type TypeFilter = 'all' | 'expense' | 'settlement' | 'member'

const EXPENSE_TYPES = ['expense_added', 'expense_updated', 'expense_deleted', 'recurring_added']
const SETTLEMENT_TYPES = ['settlement_added']
const MEMBER_TYPES = ['member_added', 'group_created']

const typeColors: Record<string, string> = {
  expense_added: 'bg-orange-50 text-orange-600',
  expense_deleted: 'bg-red-50 text-red-500',
  expense_updated: 'bg-gray-50 text-gray-500',
  settlement_added: 'bg-blue-50 text-blue-600',
  member_added: 'bg-purple-50 text-purple-600',
  group_created: 'bg-amber-50 text-amber-600',
  recurring_added: 'bg-indigo-50 text-indigo-600',
}

function activityDescription(activity: ActivityRow, userId: string): string {
  const who = activity.user_id === userId
    ? 'You'
    : activity.profile?.full_name || activity.profile?.email || 'Someone'
  const meta = activity.metadata as Record<string, string | number>

  switch (activity.activity_type) {
    case 'expense_added':    return `${who} added "${meta.title}" for ${formatCurrency(Number(meta.amount))}`
    case 'expense_updated':  return `${who} updated "${meta.title}"`
    case 'expense_deleted':  return `${who} deleted "${meta.title}"`
    case 'settlement_added': return `${who} recorded a payment of ${formatCurrency(Number(meta.amount))}`
    case 'member_added':     return `${who} added ${meta.email} to the group`
    case 'group_created':    return `${who} created the group`
    case 'recurring_added':  return `${who} set up recurring expense "${meta.title}"`
    default:                 return `${who} did something`
  }
}

export default function ActivityFeed({ activities, userId, groups, friends, friendMap }: Props) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [contextFilter, setContextFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')

  const hasFilters = typeFilter !== 'all' || contextFilter !== 'all' || dateFrom || dateTo || minAmount || maxAmount

  function clearFilters() {
    setTypeFilter('all')
    setContextFilter('all')
    setDateFrom('')
    setDateTo('')
    setMinAmount('')
    setMaxAmount('')
  }

  const filtered = useMemo(() => {
    return activities.filter(a => {
      if (typeFilter === 'expense' && !EXPENSE_TYPES.includes(a.activity_type)) return false
      if (typeFilter === 'settlement' && !SETTLEMENT_TYPES.includes(a.activity_type)) return false
      if (typeFilter === 'member' && !MEMBER_TYPES.includes(a.activity_type)) return false

      if (contextFilter !== 'all' && a.group_id !== contextFilter) return false

      if (dateFrom && a.created_at < dateFrom) return false
      if (dateTo && a.created_at > dateTo + 'T23:59:59') return false

      const amount = Number((a.metadata as any).amount || 0)
      if (minAmount && amount < parseFloat(minAmount)) return false
      if (maxAmount && amount > parseFloat(maxAmount)) return false

      return true
    })
  }, [activities, typeFilter, contextFilter, dateFrom, dateTo, minAmount, maxAmount])

  return (
    <div>
      {/* Filters */}
      <div className="mb-6 rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
        {/* Type filter */}
        <div className="mb-4 flex flex-wrap gap-1">
          {(['all', 'expense', 'settlement', 'member'] as TypeFilter[]).map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors capitalize ${
                typeFilter === t
                  ? 'bg-orange-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {t === 'all' ? 'All types' : t === 'member' ? 'Member events' : t.charAt(0).toUpperCase() + t.slice(1) + 's'}
            </button>
          ))}
        </div>

        {/* Context + amount row */}
        <div className="flex flex-wrap gap-3">
          {/* Group / Friend */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Context</label>
            <select
              value={contextFilter}
              onChange={e => setContextFilter(e.target.value)}
              className="h-8 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 focus:border-orange-400 focus:outline-none"
            >
              <option value="all">All groups & friends</option>
              {groups.length > 0 && (
                <optgroup label="Groups">
                  {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </optgroup>
              )}
              {friends.length > 0 && (
                <optgroup label="Friends">
                  {friends.map(f => <option key={f.groupId} value={f.groupId}>{f.name}</option>)}
                </optgroup>
              )}
            </select>
          </div>

          {/* Date range */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="h-8 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 focus:border-orange-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="h-8 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 focus:border-orange-400 focus:outline-none"
            />
          </div>

          {/* Amount range */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Min amount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={minAmount}
              onChange={e => setMinAmount(e.target.value)}
              placeholder="0"
              className="h-8 w-24 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 focus:border-orange-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Max amount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={maxAmount}
              onChange={e => setMaxAmount(e.target.value)}
              placeholder="∞"
              className="h-8 w-24 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 focus:border-orange-400 focus:outline-none"
            />
          </div>

          {hasFilters && (
            <div className="flex flex-col justify-end">
              <button
                onClick={clearFilters}
                className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-500 hover:bg-gray-100 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Result count */}
      <p className="mb-4 text-xs text-gray-400">
        {filtered.length} {filtered.length === 1 ? 'event' : 'events'}
        {hasFilters ? ' matching filters' : ''}
      </p>

      {/* Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
          <p className="text-sm text-gray-400">No activity matching these filters.</p>
        </div>
      ) : (
        <ol className="relative ml-4 border-l border-gray-200">
          {filtered.map(activity => {
            const isDirect = activity.group?.type === 'direct'
            const contextLabel = isDirect
              ? (friendMap[activity.group_id]?.name ? `with ${friendMap[activity.group_id].name}` : 'Direct')
              : activity.group?.name ?? 'Unknown'
            const contextHref = isDirect
              ? (friendMap[activity.group_id]?.id ? `/friends/${friendMap[activity.group_id].id}` : null)
              : `/groups/${activity.group_id}`

            return (
              <li key={activity.id} className="mb-5 ml-6">
                <span
                  className={`absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-[#fffbf7] ${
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
                      name={activity.profile?.full_name || activity.profile?.email || '?'}
                      size="xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-gray-800">
                        {activityDescription(activity, userId)}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <time className="text-xs text-gray-400">
                          {formatRelativeDate(activity.created_at)}
                        </time>
                        <span className="text-xs text-gray-300">·</span>
                        {contextHref ? (
                          <Link href={contextHref} className="text-xs text-gray-400 hover:text-orange-600 transition-colors">
                            {contextLabel}
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-400">{contextLabel}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
