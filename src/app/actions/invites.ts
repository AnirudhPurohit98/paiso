'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function sendInvite(groupId: string, email: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const normalised = email.toLowerCase().trim()

  const { data: invitee } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', normalised)
    .single()

  if (!invitee) {
    return { error: 'No account found with that email. They must sign up first.' }
  }

  if (invitee.id === user.id) {
    return { error: 'You cannot invite yourself.' }
  }

  const { data: existingMember } = await supabase
    .from('group_members')
    .select('id')
    .eq('group_id', groupId)
    .eq('user_id', invitee.id)
    .maybeSingle()

  if (existingMember) {
    return { error: 'This person is already a member of the group.' }
  }

  const { error } = await supabase.from('invites').insert({
    group_id: groupId,
    invited_by: user.id,
    invitee_email: normalised,
    invitee_id: invitee.id,
  })

  if (error) {
    if (error.code === '23505') return { error: 'An invite has already been sent to this person.' }
    return { error: error.message }
  }

  revalidatePath(`/groups/${groupId}`)
  return { success: true as const }
}

export async function acceptInvite(inviteId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: invite, error: inviteError } = await supabase
    .from('invites')
    .select('group_id, status')
    .eq('id', inviteId)
    .single()

  if (inviteError || !invite) throw new Error('Invite not found.')
  if (invite.status !== 'pending') throw new Error('Invite is no longer pending.')

  const { error: memberError } = await supabase.from('group_members').insert({
    group_id: invite.group_id,
    user_id: user.id,
    role: 'member',
  })

  if (memberError && memberError.code !== '23505') throw memberError

  await supabase.from('invites').update({ status: 'accepted' }).eq('id', inviteId)

  await supabase.from('activity_log').insert({
    group_id: invite.group_id,
    user_id: user.id,
    activity_type: 'member_added',
    metadata: { via_invite: true },
  })

  revalidatePath('/dashboard')
  revalidatePath(`/groups/${invite.group_id}`)
}

export async function declineInvite(inviteId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  await supabase.from('invites').update({ status: 'declined' }).eq('id', inviteId)

  revalidatePath('/dashboard')
}
