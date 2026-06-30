import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import FriendExpenseForm from './FriendExpenseForm'
import type { GroupMember } from '@/types'

export default async function FriendNewExpensePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId: friendId } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: friend }, { data: currentProfile }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', friendId).single(),
    supabase.from('profiles').select('*').eq('id', user.id).single(),
  ])

  if (!friend || !currentProfile) notFound()

  // Find direct group
  const { data: myMemberships } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)

  const myGroupIds = (myMemberships ?? []).map(m => m.group_id)
  let directGroupId: string | null = null
  let directGroupCurrency = 'USD'

  if (myGroupIds.length > 0) {
    const { data: shared } = await supabase
      .from('group_members')
      .select('group_id, groups!inner(id, type, currency)')
      .eq('user_id', friendId)
      .in('group_id', myGroupIds)
      .eq('groups.type', 'direct')
      .limit(1)
      .maybeSingle()

    if (shared) {
      directGroupId = shared.group_id
      directGroupCurrency = (shared.groups as unknown as { currency: string }).currency
    }
  }

  // If no direct group yet, redirect to /friends/new
  if (!directGroupId) redirect('/friends/new')

  const members: GroupMember[] = [
    { id: 'me', group_id: directGroupId, user_id: user.id, joined_at: '', role: 'admin', profile: currentProfile as any },
    { id: 'friend', group_id: directGroupId, user_id: friend.id, joined_at: '', role: 'member', profile: friend as any },
  ]

  return (
    <div className="mx-auto max-w-lg px-6 py-8">
      <FriendExpenseForm
        friendId={friendId}
        groupId={directGroupId}
        groupName={friend.full_name || friend.email}
        currency={directGroupCurrency}
        members={members}
        currentUserId={user.id}
      />
    </div>
  )
}
