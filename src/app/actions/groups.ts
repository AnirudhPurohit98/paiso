'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function createGroup(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const currency = formData.get('currency') as string
  const memberEmails = (formData.get('member_emails') as string)
    .split(',')
    .map(e => e.trim())
    .filter(Boolean)

  const { data: group, error } = await supabase
    .from('groups')
    .insert({ name, description: description || null, created_by: user.id, currency: currency || 'USD' })
    .select()
    .single()

  if (error) throw error

  // Add creator as admin
  await supabase.from('group_members').insert({
    group_id: group.id,
    user_id: user.id,
    role: 'admin',
  })

  // Look up and add members by email
  if (memberEmails.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email')
      .in('email', memberEmails)

    if (profiles && profiles.length > 0) {
      const invitesToSend = profiles
        .filter(p => p.id !== user.id)
        .map(p => ({
          group_id: group.id,
          invited_by: user.id,
          invitee_email: p.email.toLowerCase(),
          invitee_id: p.id,
        }))

      if (invitesToSend.length > 0) {
        await supabase.from('invites').insert(invitesToSend)
      }
    }
  }

  // Log activity
  await supabase.from('activity_log').insert({
    group_id: group.id,
    user_id: user.id,
    activity_type: 'group_created',
    metadata: { name },
  })

  revalidatePath('/dashboard')
  redirect(`/groups/${group.id}`)
}

export async function addMember(groupId: string, email: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .single()

  if (!profile) return { error: 'User with that email not found. They must sign up first.' }

  const { error } = await supabase.from('group_members').insert({
    group_id: groupId,
    user_id: profile.id,
    role: 'member',
  })

  if (error) {
    if (error.code === '23505') return { error: 'User is already a member.' }
    return { error: error.message }
  }

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'member_added',
    metadata: { email },
  })

  revalidatePath(`/groups/${groupId}`)
  return { success: true }
}
