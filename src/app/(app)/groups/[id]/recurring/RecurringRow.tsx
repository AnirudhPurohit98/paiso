'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toggleRecurring, deleteRecurring } from '@/app/actions/recurring'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { RecurringExpense } from '@/types'

interface Props {
  recurring: RecurringExpense
  groupId: string
  currency: string
}

const frequencyLabels: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
}

export default function RecurringRow({ recurring: initial, groupId, currency }: Props) {
  const [isActive, setIsActive] = useState(initial.is_active)
  const [deleting, setDeleting] = useState(false)

  async function handleToggle() {
    const next = !isActive
    setIsActive(next)
    await toggleRecurring(initial.id, groupId, next)
  }

  async function handleDelete() {
    if (!confirm('Delete this recurring expense?')) return
    setDeleting(true)
    await deleteRecurring(initial.id, groupId)
  }

  return (
    <div className={`flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100 transition-opacity ${deleting ? 'opacity-50' : ''}`}>
      {/* Toggle */}
      <button
        type="button"
        onClick={handleToggle}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          isActive ? 'bg-emerald-500' : 'bg-gray-200'
        }`}
        title={isActive ? 'Pause' : 'Resume'}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            isActive ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium text-gray-900 truncate">{initial.title}</p>
          <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
            {frequencyLabels[initial.frequency]}
          </span>
          {!isActive && (
            <span className="shrink-0 rounded-full bg-yellow-50 px-2 py-0.5 text-xs text-yellow-600">
              paused
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-gray-400">
          {formatCurrency(initial.amount, currency)} ·{' '}
          Paid by {initial.paid_by_profile?.full_name || initial.paid_by_profile?.email} ·{' '}
          Next: {formatDate(initial.next_occurrence)}
        </p>
      </div>

      <button
        onClick={handleDelete}
        disabled={deleting}
        className="rounded p-1.5 text-gray-300 hover:bg-red-50 hover:text-red-400 transition-colors disabled:opacity-50"
        title="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}
