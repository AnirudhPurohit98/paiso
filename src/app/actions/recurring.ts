'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { SplitType, RecurringFrequency } from '@/types'

export async function createRecurringExpense(
  groupId: string,
  title: string,
  amount: number,
  currency: string,
  paidBy: string,
  splitType: SplitType,
  frequency: RecurringFrequency,
  nextOccurrence: string,
  notes: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase.from('recurring_expenses').insert({
    group_id: groupId,
    title,
    amount,
    currency,
    paid_by: paidBy,
    split_type: splitType,
    frequency,
    next_occurrence: nextOccurrence,
    notes: notes || null,
    created_by: user.id,
  })
  if (error) throw error

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'recurring_added',
    metadata: { title, amount, frequency },
  })

  revalidatePath(`/groups/${groupId}/recurring`)
}

export async function toggleRecurring(id: string, groupId: string, isActive: boolean) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('recurring_expenses')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) throw error
  revalidatePath(`/groups/${groupId}/recurring`)
}

export async function deleteRecurring(id: string, groupId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('recurring_expenses').delete().eq('id', id)
  if (error) throw error
  revalidatePath(`/groups/${groupId}/recurring`)
}
