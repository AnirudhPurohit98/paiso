'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createFriendExpense } from '@/app/actions/friends'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import CategoryPicker from '@/components/ui/CategoryPicker'
import type { ExpenseCategory } from '@/types'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'SGD']

export default function NewFriendExpensePage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paidBy, setPaidBy] = useState<'me' | 'friend'>('me')
  const [category, setCategory] = useState<ExpenseCategory>('other')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const result = await createFriendExpense(
      fd.get('friend_email') as string,
      fd.get('title') as string,
      parseFloat(fd.get('amount') as string),
      fd.get('currency') as string,
      paidBy,
      category,
      fd.get('date') as string,
      fd.get('notes') as string,
    )

    if (result && 'error' in result) {
      setError(result.error)
      setLoading(false)
    }
    // on success, action redirects — no need to reset loading
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-8">
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <h1 className="mb-1 text-2xl font-bold text-gray-900">Add friend expense</h1>
      <p className="mb-6 text-sm text-gray-500">
        Split a bill with a friend — no group needed.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          label="Friend's email"
          name="friend_email"
          type="email"
          placeholder="friend@example.com"
          hint="They must already have an account."
          required
        />

        <Input
          label="Description"
          name="title"
          placeholder="e.g. Lunch, Uber, Movie tickets"
          required
        />

        <CategoryPicker value={category} onChange={setCategory} />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            required
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Currency</label>
            <select
              name="currency"
              defaultValue="USD"
              className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            >
              {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">Who paid?</label>
          <div className="grid grid-cols-2 gap-2">
            {(['me', 'friend'] as const).map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => setPaidBy(opt)}
                className={`rounded-lg border py-2 text-sm font-medium transition-colors ${
                  paidBy === opt
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {opt === 'me' ? 'I paid' : 'They paid'}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400">Split equally — 50/50.</p>
        </div>

        <Input
          label="Date"
          name="date"
          type="date"
          defaultValue={new Date().toISOString().split('T')[0]}
          required
        />

        <Input
          label="Notes (optional)"
          name="notes"
          placeholder="Any extra details"
        />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <Button type="submit" loading={loading} size="lg" className="mt-2">
          Add expense
        </Button>
      </form>
    </div>
  )
}
