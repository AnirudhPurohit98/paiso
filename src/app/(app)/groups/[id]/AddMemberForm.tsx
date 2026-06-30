'use client'

import { useState } from 'react'
import { UserPlus, Clock, X } from 'lucide-react'
import { sendInvite } from '@/app/actions/invites'

type PendingInvite = { id: string; invitee_email: string }

interface Props {
  groupId: string
  pendingInvites: PendingInvite[]
}

export default function AddMemberForm({ groupId, pendingInvites: initial }: Props) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [pending, setPending] = useState(initial)

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setMessage(null)

    const result = await sendInvite(groupId, email.trim())

    if ('error' in result && result.error) {
      setMessage({ type: 'error', text: result.error })
    } else {
      setMessage({ type: 'success', text: 'Invite sent! They\'ll see it in their dashboard.' })
      setPending(prev => [...prev, { id: crypto.randomUUID(), invitee_email: email.trim().toLowerCase() }])
      setEmail('')
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleInvite} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Invite by email..."
            className="h-9 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-orange-600 px-3 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50 transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Invite
          </button>
        </div>
        {message && (
          <p className={`text-xs ${message.type === 'error' ? 'text-red-500' : 'text-orange-600'}`}>
            {message.text}
          </p>
        )}
      </form>

      {pending.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-1 text-xs font-medium text-gray-400">
            <Clock className="h-3 w-3" />
            Pending invites
          </p>
          {pending.map(inv => (
            <div
              key={inv.id}
              className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-1.5"
            >
              <span className="text-xs text-amber-700">{inv.invitee_email}</span>
              <span className="text-xs text-amber-500">awaiting response</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
