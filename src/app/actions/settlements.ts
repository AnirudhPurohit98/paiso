'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function createSettlement(
  groupId: string,
  paidBy: string,
  paidTo: string,
  amount: number,
  currency: string,
  date: string,
  notes: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase.from('settlements').insert({
    group_id: groupId,
    paid_by: paidBy,
    paid_to: paidTo,
    amount,
    currency,
    date,
    notes: notes || null,
    created_by: user.id,
  })
  if (error) throw error

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'settlement_added',
    metadata: { paid_by: paidBy, paid_to: paidTo, amount },
  })

  revalidatePath(`/groups/${groupId}`)
  redirect(`/groups/${groupId}`)
}
