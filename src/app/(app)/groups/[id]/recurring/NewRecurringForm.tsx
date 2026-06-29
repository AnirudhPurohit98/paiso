'use client'

import { useState } from 'react'
import { createRecurringExpense } from '@/app/actions/recurring'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import type { GroupMember, SplitType, RecurringFrequency } from '@/types'

interface Props {
  groupId: string
  currency: string
  members: GroupMember[]
  currentUserId: string
}

export default function NewRecurringForm({ groupId, currency, members, currentUserId }: Props) {
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState(currentUserId)
  const [splitType, setSplitType] = useState<SplitType>('equal')
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly')
  const [nextOccurrence, setNextOccurrence] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await createRecurringExpense(
        groupId,
        title,
        parseFloat(amount),
        currency,
        paidBy,
        splitType,
        frequency,
        nextOccurrence,
        notes
      )
      setTitle('')
      setAmount('')
      setNotes('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Description"
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="e.g. Monthly rent, Netflix"
        required
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label={`Amount (${currency})`}
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          placeholder="0.00"
          required
        />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Frequency</label>
          <select
            value={frequency}
            onChange={e => setFrequency(e.target.value as RecurringFrequency)}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Paid by</label>
          <select
            value={paidBy}
            onChange={e => setPaidBy(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {members.map(m => (
              <option key={m.user_id} value={m.user_id}>
                {m.user_id === currentUserId ? 'You' : m.profile?.full_name || m.profile?.email}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Split</label>
          <select
            value={splitType}
            onChange={e => setSplitType(e.target.value as SplitType)}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="equal">Equal</option>
            <option value="exact">Exact</option>
            <option value="percentage">Percentage</option>
            <option value="shares">Shares</option>
          </select>
        </div>
      </div>

      <Input
        label="First occurrence"
        type="date"
        value={nextOccurrence}
        onChange={e => setNextOccurrence(e.target.value)}
        required
      />

      <Input
        label="Notes (optional)"
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder="Any additional details"
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      <Button type="submit" loading={loading}>
        Add recurring expense
      </Button>
    </form>
  )
}
