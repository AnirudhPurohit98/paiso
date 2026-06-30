export type Profile = {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  created_at: string
}

export type Group = {
  id: string
  name: string
  description: string | null
  created_by: string
  created_at: string
  currency: string
  type: 'group' | 'direct'
}

export type GroupMember = {
  id: string
  group_id: string
  user_id: string
  joined_at: string
  role: 'admin' | 'member'
  profile: Profile
}

export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares'

export type ExpenseCategory = 'food' | 'travel' | 'transport' | 'groceries' | 'entertainment' | 'utilities' | 'rent' | 'health' | 'shopping' | 'other'

export type Expense = {
  id: string
  group_id: string
  title: string
  amount: number
  currency: string
  paid_by: string
  split_type: SplitType
  category: ExpenseCategory
  date: string
  notes: string | null
  created_by: string
  created_at: string
  updated_at: string
  is_recurring: boolean
  recurring_id: string | null
  splits: ExpenseSplit[]
  paid_by_profile: Profile
}

export type ExpenseSplit = {
  id: string
  expense_id: string
  user_id: string
  amount: number
  shares: number | null
  percentage: number | null
  profile: Profile
}

export type Settlement = {
  id: string
  group_id: string
  paid_by: string
  paid_to: string
  amount: number
  currency: string
  date: string
  notes: string | null
  created_by: string
  created_at: string
  paid_by_profile: Profile
  paid_to_profile: Profile
}

export type ActivityType =
  | 'expense_added'
  | 'expense_updated'
  | 'expense_deleted'
  | 'settlement_added'
  | 'member_added'
  | 'group_created'
  | 'recurring_added'

export type Activity = {
  id: string
  group_id: string
  user_id: string
  activity_type: ActivityType
  metadata: Record<string, unknown>
  created_at: string
  profile: Profile
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

export type RecurringExpense = {
  id: string
  group_id: string
  title: string
  amount: number
  currency: string
  paid_by: string
  split_type: SplitType
  frequency: RecurringFrequency
  day_of_month: number | null
  day_of_week: number | null
  next_occurrence: string
  is_active: boolean
  notes: string | null
  created_by: string
  created_at: string
  paid_by_profile: Profile
}

export type Debt = {
  from_user_id: string
  to_user_id: string
  amount: number
  from_profile: Profile
  to_profile: Profile
}

export type InviteStatus = 'pending' | 'accepted' | 'declined'

export type Invite = {
  id: string
  group_id: string
  invited_by: string
  invitee_email: string
  invitee_id: string | null
  status: InviteStatus
  created_at: string
  group: { id: string; name: string; currency: string } | null
  invited_by_profile: Profile | null
}
