import { redirect } from 'next/navigation'
import { Bell } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import NotificationsList from './NotificationsList'
import type { Invite } from '@/types'

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: inviteRows } = await supabase
    .from('invites')
    .select('*, group:groups(id, name, currency), invited_by_profile:profiles!invites_invited_by_fkey(*)')
    .eq('invitee_id', user.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  const invites = (inviteRows ?? []) as unknown as Invite[]

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <Bell className="h-6 w-6 text-gray-700" />
        <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
        {invites.length > 0 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-semibold text-amber-700">
            {invites.length}
          </span>
        )}
      </div>

      <NotificationsList invites={invites} />
    </div>
  )
}
