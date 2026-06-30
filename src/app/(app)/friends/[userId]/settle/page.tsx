import { redirect, notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { calculateBalances, simplifyDebts } from '@/lib/balance'
import SettleForm from '@/app/(app)/groups/[id]/settle/SettleForm'
import type { Expense, Settlement, Profile, GroupMember } from '@/types'

export default async function FriendSettlePage({ params }: { params: Promise<{ userId: string }> }) {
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

  if (!directGroupId) redirect(`/friends/${friendId}`)

  const [{ data: expenseRows }, { data: settlementRows }] = await Promise.all([
    supabase.from('expenses').select('*, splits:expense_splits(*), paid_by_profile:profiles!expenses_paid_by_fkey(*)').eq('group_id', directGroupId),
    supabase.from('settlements').select('*, paid_by_profile:profiles!settlements_paid_by_fkey(*), paid_to_profile:profiles!settlements_paid_to_fkey(*)').eq('group_id', directGroupId),
  ])

  const expenses = (expenseRows ?? []) as unknown as Expense[]
  const settlements = (settlementRows ?? []) as unknown as Settlement[]

  const profileMap = new Map<string, Profile>([
    [user.id, currentProfile as Profile],
    [friend.id, friend as Profile],
  ])

  const balances = calculateBalances(expenses, settlements)
  const debts = simplifyDebts(balances, profileMap)

  const members: GroupMember[] = [
    { id: 'me', group_id: directGroupId, user_id: user.id, joined_at: '', role: 'admin', profile: currentProfile as Profile },
    { id: 'friend', group_id: directGroupId, user_id: friend.id, joined_at: '', role: 'member', profile: friend as Profile },
  ]

  return (
    <div className="mx-auto max-w-lg px-6 py-8">
      <Link href={`/friends/${friendId}`} className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" />
        Back to {friend.full_name || friend.email}
      </Link>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Settle up</h1>
      <SettleForm
        groupId={directGroupId}
        currency={directGroupCurrency}
        members={members}
        currentUserId={user.id}
        suggestedDebts={debts}
      />
    </div>
  )
}
