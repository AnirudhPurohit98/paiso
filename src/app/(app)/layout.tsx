import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: groupMemberships }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('group_members')
      .select('group_id, groups(*)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false }),
  ])

  const groups = (groupMemberships ?? [])
    .map(m => m.groups)
    .filter(Boolean)
    .flat() as Parameters<typeof Sidebar>[0]['groups']

  return (
    <div className="flex h-full">
      <Sidebar groups={groups} profile={profile!} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
