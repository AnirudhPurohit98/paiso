'use client'

import { useState } from 'react'
import { Check, X, Users, Bell } from 'lucide-react'
import { acceptInvite, declineInvite } from '@/app/actions/invites'
import { formatDate } from '@/lib/utils'
import type { Invite } from '@/types'

export default function NotificationsList({ invites: initial }: { invites: Invite[] }) {
  const [invites, setInvites] = useState(initial)
  const [loading, setLoading] = useState<string | null>(null)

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

  if (invites.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-gray-200 py-16 text-center">
        <Bell className="mx-auto mb-3 h-8 w-8 text-gray-300" />
        <p className="text-sm font-medium text-gray-500">You're all caught up</p>
        <p className="mt-1 text-xs text-gray-400">No pending notifications.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {invites.map(invite => (
        <div
          key={invite.id}
          className="flex items-start justify-between gap-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50">
              <Users className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">
                Group invite: {invite.group?.name ?? 'Unknown group'}
              </p>
              <p className="mt-0.5 text-sm text-gray-500">
                <span className="font-medium text-gray-700">
                  {invite.invited_by_profile?.full_name || invite.invited_by_profile?.email || 'Someone'}
                </span>
                {' '}invited you to join
              </p>
              <p className="mt-1 text-xs text-gray-400">
                {invite.group?.currency} · {formatDate(invite.created_at)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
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
  )
}

