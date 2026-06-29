'use client'

import { useState } from 'react'
import { createSettlement } from '@/app/actions/settlements'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import type { GroupMember, Debt } from '@/types'

interface Props {
  groupId: string
  currency: string
  members: GroupMember[]
  currentUserId: string
  suggestedDebts: Debt[]
}

export default function SettleForm({ groupId, currency, members, currentUserId, suggestedDebts }: Props) {
  const [paidBy, setPaidBy] = useState(currentUserId)
  const [paidTo, setPaidTo] = useState(() => {
    const firstOtherDebt = suggestedDebts.find(d => d.from_user_id === currentUserId)
    return firstOtherDebt?.to_user_id ?? members.find(m => m.user_id !== currentUserId)?.user_id ?? ''
  })
  const [amount, setAmount] = useState(() => {
    const debt = suggestedDebts.find(d => d.from_user_id === currentUserId)
    return debt ? String(debt.amount) : ''
  })
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function selectDebt(debt: Debt) {
    setPaidBy(debt.from_user_id)
    setPaidTo(debt.to_user_id)
    setAmount(String(debt.amount))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (paidBy === paidTo) { setError('Payer and recipient must be different.'); return }

    setLoading(true)
    try {
      await createSettlement(groupId, paidBy, paidTo, parseFloat(amount), currency, date, notes)
    } catch (err) {
      if (err instanceof Error && (err as { digest?: string }).digest?.startsWith('NEXT_REDIRECT')) throw err
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div>
      {suggestedDebts.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 text-sm font-medium text-gray-600">Quick settle</p>
          <div className="flex flex-wrap gap-2">
            {suggestedDebts.map((debt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => selectDebt(debt)}
                className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
              >
                {debt.from_user_id === currentUserId ? 'You' : debt.from_profile?.full_name?.split(' ')[0]}
                {' → '}
                {debt.to_user_id === currentUserId ? 'you' : debt.to_profile?.full_name?.split(' ')[0]}
                {': '}
                {new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(debt.amount)}
              </button>
            ))}
          </div>
        </div>
      )}

      <h2 className="mb-4 text-sm font-semibold text-gray-600">Record a payment</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Who paid</label>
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
          <label className="text-sm font-medium text-gray-700">Paid to</label>
          <select
            value={paidTo}
            onChange={e => setPaidTo(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {members
              .filter(m => m.user_id !== paidBy)
              .map(m => (
                <option key={m.user_id} value={m.user_id}>
                  {m.user_id === currentUserId ? 'You' : m.profile?.full_name || m.profile?.email}
                </option>
              ))}
          </select>
        </div>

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
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            required
          />
        </div>

        <Input
          label="Notes (optional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="e.g. Venmo, cash"
        />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <Button type="submit" loading={loading} size="lg">
          Record payment
        </Button>
      </form>
    </div>
  )
}
