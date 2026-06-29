'use client'

import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { addMember } from '@/app/actions/groups'

interface Props {
  groupId: string
}

export default function AddMemberForm({ groupId }: Props) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setMessage(null)

    const result = await addMember(groupId, email.trim())

    if ('error' in result && result.error) {
      setMessage({ type: 'error', text: result.error })
    } else {
      setMessage({ type: 'success', text: 'Member added!' })
      setEmail('')
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleAdd} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Add by email..."
          className="h-9 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
      {message && (
        <p className={`text-xs ${message.type === 'error' ? 'text-red-500' : 'text-emerald-600'}`}>
          {message.text}
        </p>
      )}
    </form>
  )
}
