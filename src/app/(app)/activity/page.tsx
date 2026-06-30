import { redirect } from 'next/navigation'
import { Clock } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import ActivityFeed from './ActivityFeed'

export default async function GlobalActivityPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: memberships } = await supabase
    .from('group_members')
    .select('group_id, groups(id, name, type)')
    .eq('user_id', user.id)

  const allGroups = (memberships ?? []).map(m => m.groups).filter(Boolean).flat() as any[]
  const allGroupIds = allGroups.map((g: any) => g.id)

  const regularGroups = allGroups
    .filter((g: any) => g.type !== 'direct')
    .map((g: any) => ({ id: g.id, name: g.name }))

  const directGroupIds = allGroups.filter((g: any) => g.type === 'direct').map((g: any) => g.id)

  type FriendEntry = { groupId: string; id: string; name: string }
  let friends: FriendEntry[] = []
  const friendMap: Record<string, { id: string; name: string }> = {}

  if (directGroupIds.length > 0) {
    const { data: friendMembers } = await supabase
      .from('group_members')
      .select('user_id, group_id, profile:profiles(id, full_name, email)')
      .in('group_id', directGroupIds)
      .neq('user_id', user.id)

    for (const m of friendMembers ?? []) {
      const p = m.profile as any
      const name = p?.full_name || p?.email || 'Friend'
      friendMap[m.group_id] = { id: m.user_id, name }
      friends.push({ groupId: m.group_id, id: m.user_id, name })
    }
  }

  const { data: activityRows } = allGroupIds.length > 0
    ? await supabase
        .from('activity_log')
        .select('*, profile:profiles(*), group:groups(id, name, type)')
        .in('group_id', allGroupIds)
        .order('created_at', { ascending: false })
        .limit(300)
    : { data: [] }

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <Clock className="h-6 w-6 text-gray-700" />
        <h1 className="text-2xl font-bold text-gray-900">Activity</h1>
      </div>

      <ActivityFeed
        activities={(activityRows ?? []) as any[]}
        userId={user.id}
        groups={regularGroups}
        friends={friends}
        friendMap={friendMap}
      />
    </div>
  )
}
