'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createExpense } from '@/app/actions/expenses'
import { formatCurrency, roundTo2 } from '@/lib/utils'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Avatar from '@/components/ui/Avatar'
import CategoryPicker from '@/components/ui/CategoryPicker'
import type { GroupMember, SplitType, ExpenseCategory } from '@/types'

interface Props {
  groupId: string
  groupName: string
  currency: string
  members: GroupMember[]
  currentUserId: string
}

type SplitEntry = {
  user_id: string
  amount: number
  shares: number
  percentage: number
  included: boolean
}

function buildSplits(
  members: GroupMember[],
  total: number,
  splitType: SplitType,
  entries: SplitEntry[]
): SplitEntry[] {
  const included = entries.filter(e => e.included)
  if (included.length === 0 || total <= 0) return entries

  if (splitType === 'equal') {
    const perPerson = roundTo2(total / included.length)
    const remainder = roundTo2(total - perPerson * included.length)
    return entries.map((e, i) => {
      if (!e.included) return e
      const includedIndex = entries.filter(x => x.included).indexOf(e)
      const amount = includedIndex === 0 ? roundTo2(perPerson + remainder) : perPerson
      return { ...e, amount }
    })
  }

  if (splitType === 'percentage') {
    return entries.map(e => ({
      ...e,
      amount: e.included ? roundTo2((e.percentage / 100) * total) : 0,
    }))
  }

  if (splitType === 'shares') {
    const totalShares = included.reduce((s, e) => s + e.shares, 0)
    if (totalShares === 0) return entries
    return entries.map(e => ({
      ...e,
      amount: e.included ? roundTo2((e.shares / totalShares) * total) : 0,
    }))
  }

  return entries // exact — user sets amounts directly
}

export default function ExpenseForm({ groupId, groupName, currency, members, currentUserId }: Props) {
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('other')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [paidBy, setPaidBy] = useState(currentUserId)
  const [splitType, setSplitType] = useState<SplitType>('equal')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [entries, setEntries] = useState<SplitEntry[]>(
    members.map(m => ({
      user_id: m.user_id,
      amount: 0,
      shares: 1,
      percentage: roundTo2(100 / members.length),
      included: true,
    }))
  )

  const totalAmount = parseFloat(amount) || 0

  useEffect(() => {
    if (splitType !== 'exact') {
      setEntries(prev => buildSplits(members, totalAmount, splitType, prev))
    }
  }, [totalAmount, splitType, members])

  function updateEntry(userId: string, field: keyof SplitEntry, value: number | boolean) {
    setEntries(prev => {
      const next = prev.map(e => (e.user_id === userId ? { ...e, [field]: value } : e))
      if (splitType !== 'exact') return buildSplits(members, totalAmount, splitType, next)
      return next
    })
  }

  function toggleIncluded(userId: string) {
    setEntries(prev => {
      const next = prev.map(e => (e.user_id === userId ? { ...e, included: !e.included } : e))
      if (splitType !== 'exact') return buildSplits(members, totalAmount, splitType, next)
      return next
    })
  }

  const splitSum = entries.filter(e => e.included).reduce((s, e) => s + e.amount, 0)
  const splitError =
    totalAmount > 0 && Math.abs(splitSum - totalAmount) > 0.02
      ? `Splits sum to ${formatCurrency(splitSum, currency)}, but total is ${formatCurrency(totalAmount, currency)}`
      : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (splitError) { setError(splitError); return }

    setLoading(true)
    try {
      await createExpense(
        groupId,
        title,
        totalAmount,
        currency,
        paidBy,
        splitType,
        category,
        date,
        notes,
        entries.filter(e => e.included).map(e => ({
          user_id: e.user_id,
          amount: e.amount,
          shares: splitType === 'shares' ? e.shares : undefined,
          percentage: splitType === 'percentage' ? e.percentage : undefined,
        }))
      )
    } catch (err) {
      if (err instanceof Error && (err as { digest?: string }).digest?.startsWith('NEXT_REDIRECT')) throw err
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  const splitTabs: { label: string; value: SplitType }[] = [
    { label: 'Equal', value: 'equal' },
    { label: 'Exact', value: 'exact' },
    { label: '%', value: 'percentage' },
    { label: 'Shares', value: 'shares' },
  ]

  return (
    <>
      <Link
        href={`/groups/${groupId}`}
        className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {groupName}
      </Link>

      <h1 className="mb-6 text-2xl font-bold text-gray-900">Add expense</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          label="Description"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g. Dinner, Uber, Groceries"
          required
        />

        <CategoryPicker value={category} onChange={setCategory} />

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

        {/* Paid by */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Paid by</label>
          <select
            value={paidBy}
            onChange={e => setPaidBy(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          >
            {members.map(m => (
              <option key={m.user_id} value={m.user_id}>
                {m.user_id === currentUserId ? 'You' : m.profile?.full_name || m.profile?.email}
              </option>
            ))}
          </select>
        </div>

        {/* Split type */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">Split</label>
          <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-1">
            {splitTabs.map(tab => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSplitType(tab.value)}
                className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-all ${
                  splitType === tab.value
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Member splits */}
        <div className="flex flex-col gap-2">
          {entries.map(entry => {
            const member = members.find(m => m.user_id === entry.user_id)
            if (!member) return null
            const name =
              member.user_id === currentUserId
                ? 'You'
                : member.profile?.full_name || member.profile?.email || ''

            return (
              <div
                key={entry.user_id}
                className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
                  entry.included ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50 opacity-50'
                }`}
              >
                {/* Toggle */}
                <button
                  type="button"
                  onClick={() => toggleIncluded(entry.user_id)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
                    entry.included
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-gray-300'
                  }`}
                >
                  {entry.included && (
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>

                <Avatar
                  name={member.profile?.full_name || member.profile?.email || ''}
                  size="xs"
                />

                <span className="flex-1 text-sm text-gray-700">{name}</span>

                {/* Split inputs */}
                {splitType === 'exact' && (
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={entry.amount || ''}
                    onChange={e => updateEntry(entry.user_id, 'amount', parseFloat(e.target.value) || 0)}
                    disabled={!entry.included}
                    className="w-24 rounded-lg border border-gray-200 px-2 py-1 text-right text-sm focus:border-orange-500 focus:outline-none disabled:opacity-50"
                    placeholder="0.00"
                  />
                )}
                {splitType === 'percentage' && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={entry.percentage || ''}
                      onChange={e => updateEntry(entry.user_id, 'percentage', parseFloat(e.target.value) || 0)}
                      disabled={!entry.included}
                      className="w-20 rounded-lg border border-gray-200 px-2 py-1 text-right text-sm focus:border-orange-500 focus:outline-none disabled:opacity-50"
                    />
                    <span className="text-sm text-gray-400">%</span>
                  </div>
                )}
                {splitType === 'shares' && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={entry.shares || ''}
                      onChange={e => updateEntry(entry.user_id, 'shares', parseInt(e.target.value) || 0)}
                      disabled={!entry.included}
                      className="w-16 rounded-lg border border-gray-200 px-2 py-1 text-right text-sm focus:border-orange-500 focus:outline-none disabled:opacity-50"
                    />
                    <span className="text-xs text-gray-400">shares</span>
                  </div>
                )}

                {/* Computed amount (for non-exact modes) */}
                {splitType !== 'exact' && (
                  <span className="min-w-[4.5rem] text-right text-sm font-medium text-gray-600">
                    {entry.included ? formatCurrency(entry.amount, currency) : '—'}
                  </span>
                )}
              </div>
            )
          })}
        </div>

        {splitError && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{splitError}</p>
        )}

        <Input
          label="Notes (optional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Any additional details"
        />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <Button type="submit" loading={loading} size="lg" className="mt-2" disabled={!!splitError}>
          Save expense
        </Button>
      </form>
    </>
  )
}
