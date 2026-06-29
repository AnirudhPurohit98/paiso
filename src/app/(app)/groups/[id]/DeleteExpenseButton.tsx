'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { deleteExpense } from '@/app/actions/expenses'

interface Props {
  expenseId: string
  groupId: string
}

export default function DeleteExpenseButton({ expenseId, groupId }: Props) {
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!confirm('Delete this expense?')) return
    setLoading(true)
    await deleteExpense(expenseId, groupId)
    setLoading(false)
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="rounded p-1 text-gray-300 hover:bg-red-50 hover:text-red-400 transition-colors disabled:opacity-50"
      title="Delete expense"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  )
}
