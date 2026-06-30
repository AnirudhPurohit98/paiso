'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { SplitType, ExpenseCategory } from '@/types'

type SplitInput = {
  user_id: string
  amount: number
  shares?: number
  percentage?: number
}

export async function createExpense(
  groupId: string,
  title: string,
  amount: number,
  currency: string,
  paidBy: string,
  splitType: SplitType,
  category: ExpenseCategory,
  date: string,
  notes: string,
  splits: SplitInput[]
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: expense, error } = await supabase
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

  if (error) throw error

  const { error: splitsError } = await supabase.from('expense_splits').insert(
    splits.map(s => ({
      expense_id: expense.id,
      user_id: s.user_id,
      amount: s.amount,
      shares: s.shares ?? null,
      percentage: s.percentage ?? null,
    }))
  )
  if (splitsError) throw splitsError

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'expense_added',
    metadata: { expense_id: expense.id, title, amount },
  })

  revalidatePath(`/groups/${groupId}`)
  redirect(`/groups/${groupId}`)
}

export async function deleteExpense(expenseId: string, groupId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: expense } = await supabase
    .from('expenses')
    .select('title, amount')
    .eq('id', expenseId)
    .single()

  const { error } = await supabase.from('expenses').delete().eq('id', expenseId)
  if (error) throw error

  await supabase.from('activity_log').insert({
    group_id: groupId,
    user_id: user.id,
    activity_type: 'expense_deleted',
    metadata: { expense_id: expenseId, title: expense?.title, amount: expense?.amount },
  })

  revalidatePath(`/groups/${groupId}`)
}
