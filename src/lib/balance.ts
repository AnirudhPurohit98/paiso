import type { Expense, Settlement, Profile, Debt } from '@/types'

export function calculateBalances(
  expenses: Expense[],
  settlements: Settlement[]
): Map<string, number> {
  const balances = new Map<string, number>()

  const add = (id: string, delta: number) => {
    balances.set(id, (balances.get(id) ?? 0) + delta)
  }

  for (const expense of expenses) {
    add(expense.paid_by, expense.amount)
    for (const split of expense.splits) {
      add(split.user_id, -split.amount)
    }
  }

  for (const settlement of settlements) {
    add(settlement.paid_by, settlement.amount)
    add(settlement.paid_to, -settlement.amount)
  }

  return balances
}

export function simplifyDebts(
  balances: Map<string, number>,
  profiles: Map<string, Profile>
): Debt[] {
  const debts: Debt[] = []
  const creditors: { id: string; amount: number }[] = []
  const debtors: { id: string; amount: number }[] = []

  for (const [userId, balance] of balances) {
    if (balance > 0.005) creditors.push({ id: userId, amount: balance })
    else if (balance < -0.005) debtors.push({ id: userId, amount: -balance })
  }

  creditors.sort((a, b) => b.amount - a.amount)
  debtors.sort((a, b) => b.amount - a.amount)

  let ci = 0
  let di = 0

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci]
    const debtor = debtors[di]
    const amount = Math.min(creditor.amount, debtor.amount)

    if (amount > 0.005) {
      debts.push({
        from_user_id: debtor.id,
        to_user_id: creditor.id,
        amount: Math.round(amount * 100) / 100,
        from_profile: profiles.get(debtor.id)!,
        to_profile: profiles.get(creditor.id)!,
      })
    }

    creditor.amount -= amount
    debtor.amount -= amount

    if (creditor.amount < 0.005) ci++
    if (debtor.amount < 0.005) di++
  }

  return debts
}
