import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ExpenseForm from './ExpenseForm'
import type { GroupMember } from '@/types'

export default async function NewExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: memberRows }] = await Promise.all([
    supabase.from('groups').select('id, name, currency').eq('id', id).single(),
    supabase
      .from('group_members')
      .select('*, profile:profiles(*)')
      .eq('group_id', id),
  ])

  if (!group) notFound()

  const members = (memberRows ?? []) as unknown as GroupMember[]
  const isMember = members.some(m => m.user_id === user.id)
  if (!isMember) notFound()

  return (
    <div className="mx-auto max-w-lg px-6 py-8">
      <ExpenseForm
        groupId={id}
        groupName={group.name}
        currency={group.currency}
        members={members}
        currentUserId={user.id}
      />
    </div>
  )
}
