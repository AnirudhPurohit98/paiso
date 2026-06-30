'use client'

import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar, LabelList,
} from 'recharts'
import { CATEGORY_MAP } from '@/lib/categories'

export type CategoryDatum = { category: string; total: number }
export type MonthlyDatum  = { month: string; label: string; spent: number; received: number }
export type RankDatum     = { name: string; total: number; id: string }
export type BalanceDatum  = { name: string; value: number }

interface Props {
  categoryData: CategoryDatum[]
  monthlyData:  MonthlyDatum[]
  topFriends:   RankDatum[]
  topGroups:    RankDatum[]
  balanceData:  BalanceDatum[]
  currency: string
}

function fmt(value: number, currency: string) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency, maximumFractionDigits: 0,
  }).format(value)
}

// Colors for settled vs owe donut
const BALANCE_COLORS = ['#22c55e', '#f97316']

export default function DashboardCharts({ categoryData, monthlyData, topFriends, topGroups, balanceData, currency }: Props) {
  const hasCategories = categoryData.some(d => d.total > 0)
  const hasMonthly    = monthlyData.some(d => d.spent > 0 || d.received > 0)
  const hasFriends    = topFriends.length > 0
  const hasGroups     = topGroups.length > 0
  const hasBalance    = balanceData.some(d => d.value > 0)

  if (!hasCategories && !hasMonthly && !hasFriends && !hasGroups) return null

  return (
    <div className="mb-8 flex flex-col gap-6">

      {/* Row 1: category donut + monthly line */}
      {(hasCategories || hasMonthly) && (
        <div className="grid gap-6 lg:grid-cols-2">

          {hasCategories && (
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
              <h2 className="mb-4 text-sm font-semibold text-gray-700">Spending by category</h2>
              <div className="flex gap-4">
                <ResponsiveContainer width="55%" height={180}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="total"
                      nameKey="category"
                      cx="50%" cy="50%"
                      innerRadius={45} outerRadius={80}
                      labelLine={false}
                    >
                      {categoryData.map(entry => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_MAP[entry.category as keyof typeof CATEGORY_MAP]?.color ?? '#78716c'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => fmt(Number(value), currency)}
                      labelFormatter={(label) => {
                        const cat = CATEGORY_MAP[label as keyof typeof CATEGORY_MAP]
                        return cat ? `${cat.emoji} ${cat.label}` : label
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="flex flex-1 flex-col justify-center gap-1.5 overflow-hidden">
                  {categoryData.filter(d => d.total > 0).slice(0, 6).map(entry => {
                    const cat = CATEGORY_MAP[entry.category as keyof typeof CATEGORY_MAP]
                    return (
                      <div key={entry.category} className="flex items-center gap-2 text-xs">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: cat?.color ?? '#78716c' }} />
                        <span className="truncate text-gray-600">{cat?.emoji} {cat?.label ?? entry.category}</span>
                        <span className="ml-auto shrink-0 font-medium text-gray-800">{fmt(entry.total, currency)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {hasMonthly && (
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
              <h2 className="mb-4 text-sm font-semibold text-gray-700">Monthly activity</h2>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={monthlyData} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => fmt(v, currency)} width={58} />
                  <Tooltip formatter={(value) => fmt(Number(value), currency)} />
                  <Line type="monotone" dataKey="spent"    name="Your share" stroke="#f97316" strokeWidth={2} dot={{ r: 3, fill: '#f97316' }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="received" name="You lent"   stroke="#22c55e" strokeWidth={2} dot={{ r: 3, fill: '#22c55e' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
              <div className="mt-2 flex gap-4 justify-end">
                <span className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="h-2 w-2 rounded-full bg-orange-500" /> Your share
                </span>
                <span className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="h-2 w-2 rounded-full bg-green-500" /> You lent
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Row 2: top friends + top groups */}
      {(hasFriends || hasGroups) && (
        <div className="grid gap-6 lg:grid-cols-2">

          {hasFriends && (
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
              <h2 className="mb-4 text-sm font-semibold text-gray-700">Top friends by spend</h2>
              <ResponsiveContainer width="100%" height={topFriends.length * 40 + 8}>
                <BarChart data={topFriends} layout="vertical" barSize={16} margin={{ left: 8, right: 64, top: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#374151' }} axisLine={false} tickLine={false} width={72} />
                  <Tooltip formatter={(value) => fmt(Number(value), currency)} />
                  <Bar dataKey="total" name="Shared expenses" fill="#f97316" radius={[0, 4, 4, 0]}>
                    <LabelList
                      dataKey="total"
                      position="right"
                      formatter={(v: unknown) => fmt(Number(v), currency)}
                      style={{ fontSize: 11, fill: '#6b7280' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {hasGroups && (
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
              <h2 className="mb-4 text-sm font-semibold text-gray-700">Top groups by spend</h2>
              <ResponsiveContainer width="100%" height={topGroups.length * 40 + 8}>
                <BarChart data={topGroups} layout="vertical" barSize={16} margin={{ left: 8, right: 64, top: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#374151' }} axisLine={false} tickLine={false} width={72} />
                  <Tooltip formatter={(value) => fmt(Number(value), currency)} />
                  <Bar dataKey="total" name="Your share" fill="#3b82f6" radius={[0, 4, 4, 0]}>
                    <LabelList
                      dataKey="total"
                      position="right"
                      formatter={(v: unknown) => fmt(Number(v), currency)}
                      style={{ fontSize: 11, fill: '#6b7280' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Row 3: settled vs pending donut */}
      {hasBalance && (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100 lg:w-1/2">
          <h2 className="mb-4 text-sm font-semibold text-gray-700">Your expense volume</h2>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={140} height={140}>
              <PieChart>
                <Pie
                  data={balanceData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%" cy="50%"
                  innerRadius={40} outerRadius={65}
                  labelLine={false}
                  startAngle={90} endAngle={-270}
                >
                  {balanceData.map((entry, i) => (
                    <Cell key={entry.name} fill={BALANCE_COLORS[i % BALANCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => fmt(Number(value), currency)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-3">
              {balanceData.map((entry, i) => (
                <div key={entry.name} className="flex items-center gap-2 text-sm">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: BALANCE_COLORS[i % BALANCE_COLORS.length] }} />
                  <span className="text-gray-600">{entry.name}</span>
                  <span className="ml-2 font-semibold text-gray-900">{fmt(entry.value, currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
