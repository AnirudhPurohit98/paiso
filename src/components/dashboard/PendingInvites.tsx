'use client'

import { useState } from 'react'
import { Check, X, Mail } from 'lucide-react'
import { acceptInvite, declineInvite } from '@/app/actions/invites'
import type { Invite } from '@/types'

interface Props {
  invites: Invite[]
}

export default function PendingInvites({ invites: initial }: Props) {
  const [invites, setInvites] = useState(initial)
  const [loading, setLoading] = useState<string | null>(null)

  if (invites.length === 0) return null

  async function handleAccept(id: string) {
    setLoading(id)
    try {
      await acceptInvite(id)
      setInvites(prev => prev.filter(i => i.id !== id))
    } finally {
      setLoading(null)
    }
  }

  async function handleDecline(id: string) {
    setLoading(id)
    try {
      await declineInvite(id)
      setInvites(prev => prev.filter(i => i.id !== id))
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="mb-8">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
        <Mail className="h-4 w-4 text-amber-500" />
        Pending invites
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
          {invites.length}
        </span>
      </h2>
      <div className="flex flex-col gap-3">
        {invites.map(invite => (
          <div
            key={invite.id}
            className="flex items-center justify-between rounded-xl bg-amber-50 p-4 ring-1 ring-amber-100"
          >
            <div>
              <p className="font-semibold text-gray-900">{invite.group?.name ?? 'Unknown group'}</p>
              <p className="mt-0.5 text-sm text-gray-500">
                Invited by{' '}
                {invite.invited_by_profile?.full_name || invite.invited_by_profile?.email || 'someone'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleDecline(invite.id)}
                disabled={loading === invite.id}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Decline
              </button>
              <button
                onClick={() => handleAccept(invite.id)}
                disabled={loading === invite.id}
                className="flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-3 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50 transition-colors"
              >
                <Check className="h-3.5 w-3.5" />
                Accept
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
