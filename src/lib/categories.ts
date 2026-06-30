import type { ExpenseCategory } from '@/types'

export const CATEGORIES: { value: ExpenseCategory; label: string; emoji: string; color: string }[] = [
  { value: 'food',          label: 'Food',          emoji: '🍽️', color: '#f97316' },
  { value: 'travel',        label: 'Travel',        emoji: '✈️', color: '#3b82f6' },
  { value: 'transport',     label: 'Transport',     emoji: '🚗', color: '#06b6d4' },
  { value: 'groceries',     label: 'Groceries',     emoji: '🛒', color: '#22c55e' },
  { value: 'entertainment', label: 'Entertainment', emoji: '🎬', color: '#a855f7' },
  { value: 'utilities',     label: 'Utilities',     emoji: '⚡', color: '#eab308' },
  { value: 'rent',          label: 'Rent',          emoji: '🏠', color: '#ec4899' },
  { value: 'health',        label: 'Health',        emoji: '💊', color: '#ef4444' },
  { value: 'shopping',      label: 'Shopping',      emoji: '🛍️', color: '#8b5cf6' },
  { value: 'other',         label: 'Other',         emoji: '📦', color: '#78716c' },
]

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map(c => [c.value, c])) as Record<ExpenseCategory, typeof CATEGORIES[0]>
