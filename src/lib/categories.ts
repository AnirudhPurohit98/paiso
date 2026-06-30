import type { ExpenseCategory } from '@/types'

export const CATEGORIES: { value: ExpenseCategory; label: string; emoji: string }[] = [
  { value: 'food',          label: 'Food',          emoji: '🍽️' },
  { value: 'travel',        label: 'Travel',        emoji: '✈️' },
  { value: 'transport',     label: 'Transport',     emoji: '🚗' },
  { value: 'groceries',     label: 'Groceries',     emoji: '🛒' },
  { value: 'entertainment', label: 'Entertainment', emoji: '🎬' },
  { value: 'utilities',     label: 'Utilities',     emoji: '⚡' },
  { value: 'rent',          label: 'Rent',          emoji: '🏠' },
  { value: 'health',        label: 'Health',        emoji: '💊' },
  { value: 'shopping',      label: 'Shopping',      emoji: '🛍️' },
  { value: 'other',         label: 'Other',         emoji: '📦' },
]

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map(c => [c.value, c])) as Record<ExpenseCategory, typeof CATEGORIES[0]>
