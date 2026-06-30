'use client'

import { CATEGORIES } from '@/lib/categories'
import type { ExpenseCategory } from '@/types'

interface Props {
  value: ExpenseCategory
  onChange: (v: ExpenseCategory) => void
}

export default function CategoryPicker({ value, onChange }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-gray-700">Category</label>
      <div className="grid grid-cols-5 gap-1.5">
        {CATEGORIES.map(cat => (
          <button
            key={cat.value}
            type="button"
            onClick={() => onChange(cat.value)}
            className={`flex flex-col items-center gap-1 rounded-lg border py-2.5 transition-colors ${
              value === cat.value
                ? 'border-orange-400 bg-orange-50'
                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <span className="text-lg leading-none">{cat.emoji}</span>
            <span className={`text-[10px] font-medium leading-tight ${
              value === cat.value ? 'text-orange-700' : 'text-gray-500'
            }`}>
              {cat.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
