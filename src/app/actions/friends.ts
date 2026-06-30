'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { SplitType, ExpenseCategory } from '@/types'

async function findOrCreateDirectGroup(
  supabase: SupabaseClient,
  currentUserId: string,
  friendId: string,
  currency: string,
): Promise<string> {
  // Find direct groups the current user belongs to
  const { data: myGroups } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', currentUserId)

  const myGroupIds = (myGroups ?? []).map(g => g.group_id)

  if (myGroupIds.length > 0) {
    // Find a direct group that the friend is also in
    const { data: shared } = await supabase
      .from('group_members')
      .select('group_id, groups!inner(type)')
      .eq('user_id', friendId)
      .in('group_id', myGroupIds)
      .eq('groups.type', 'direct')
      .limit(1)
      .maybeSingle()

    if (shared) return shared.group_id
  }

  // Create a new direct group
  const { data: group, error } = await supabase
    .from('groups')
    .insert({ name: 'direct', created_by: currentUserId, currency, type: 'direct' })
    .select()
    .single()

  if (error) throw error

  // Add current user as admin first, then friend as member
  await supabase.from('group_members').insert({ group_id: group.id, user_id: currentUserId, role: 'admin' })
  await supabase.from('group_members').insert({ group_id: group.id, user_id: friendId, role: 'member' })

  return group.id
}

export async function createFriendExpense(
  friendEmail: string,
  title: string,
  amount: number,
  currency: string,
  paidBy: 'me' | 'friend',
  category: ExpenseCategory,
  date: string,
  notes: string,
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const normalised = friendEmail.toLowerCase().trim()
  const { data: friend } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', normalised)
    .single()

  if (!friend) return { error: 'No account found with that email. They must sign up first.' }
  if (friend.id === user.id) return { error: 'You cannot add an expense with yourself.' }

  const groupId = await findOrCreateDirectGroup(supabase, user.id, friend.id, currency)

  const paidById = paidBy === 'me' ? user.id : friend.id
  const friendShare = Math.round((amount / 2) * 100) / 100
  const myShare = Math.round((amount - friendShare) * 100) / 100

  const { data: expense, error: expenseError } = await supabase
    .from('expenses')
    .insert({
      group_id: groupId,
      title,
      amount,
      currency,
      paid_by: paidById,
      split_type: 'equal',
      category,
      date,
      notes: notes || null,
      created_by: user.id,
    })
    .select()
    .single()

  if (expenseError) throw expenseError

  await supabase.from('expense_splits').insert([
    { expense_id: expense.id, user_id: user.id, amount: myShare },
    { expense_id: expense.id, user_id: friend.id, amount: friendShare },
  ])

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'expense_added',
    metadata: { title, amount },
  })

  revalidatePath('/dashboard')
  revalidatePath(`/friends/${friend.id}`)
  redirect(`/friends/${friend.id}`)
}

// Used on the friend detail page for full split-mode expense creation
export async function addFriendGroupExpense(
  friendId: string,
  groupId: string,
  title: string,
  amount: number,
  currency: string,
  paidBy: string,
  splitType: SplitType,
  category: ExpenseCategory,
  date: string,
  notes: string,
  splits: { user_id: string; amount: number; shares?: number; percentage?: number }[],
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: expense, error: expenseError } = await supabase
    .from('expenses')
    .insert({
      group_id: groupId,
      title,
      amount,
      currency,
      paid_by: paidBy,
      split_type: splitType,
      category,
      date,
      notes: notes || null,
      created_by: user.id,
    })
    .select()
    .single()

  if (expenseError) throw expenseError

  await supabase.from('expense_splits').insert(
    splits.map(s => ({ expense_id: expense.id, ...s }))
  )

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'expense_added',
    metadata: { title, amount },
  })

  revalidatePath('/dashboard')
  revalidatePath(`/friends/${friendId}`)
  redirect(`/friends/${friendId}`)
}
