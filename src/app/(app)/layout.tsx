import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: groupMemberships }, { count: notificationCount }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('group_members')
      .select('group_id, groups(*)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false }),
    supabase
      .from('invites')
      .select('id', { count: 'exact', head: true })
      .eq('invitee_id', user.id)
      .eq('status', 'pending'),
  ])

  const allGroups = (groupMemberships ?? []).map(m => m.groups).filter(Boolean).flat() as any[]
  const groups = allGroups.filter((g: any) => g.type !== 'direct') as Parameters<typeof Sidebar>[0]['groups']

  const directGroupIds = allGroups.filter((g: any) => g.type === 'direct').map((g: any) => g.id)

  let friends: Parameters<typeof Sidebar>[0]['friends'] = []
  if (directGroupIds.length > 0) {
    const { data: friendMembers } = await supabase
      .from('group_members')
      .select('user_id, profile:profiles(*)')
      .in('group_id', directGroupIds)
      .neq('user_id', user.id)

    friends = (friendMembers ?? []).map(m => m.profile as any).filter(Boolean)
  }

  return (
    <div className="flex h-full">
      <Sidebar groups={groups} profile={profile!} friends={friends} notificationCount={notificationCount ?? 0} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
