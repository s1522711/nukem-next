type OrderSummary = {
  total: number
  couponCode: string | null
  items: { itemCode: string; quantity: number; price: number }[]
}

export type Achievement = {
  id: string
  name: string
  description: string
  unlocked: boolean
}

// Works out which achievements a set of orders earns. Unlocks are saved by syncAchievements.
export function computeAchievements(orders: OrderSummary[], classifiedCodes: Set<string>): Achievement[] {
  const lines = orders.flatMap(o => o.items)
  const paidLines = lines.filter(l => l.price > 0) // free coupon items don't count as purchases
  const owned = new Set(paidLines.map(l => l.itemCode))
  const totalSpend = orders.reduce((sum, o) => sum + o.total, 0)

  return [
    {
      id: 'first-strike',
      name: 'First Strike',
      description: 'Place your first order.',
      unlocked: orders.length >= 1,
    },
    {
      id: 'overkill',
      name: 'Overkill',
      description: 'Buy 99 of a single item in one order.',
      unlocked: lines.some(l => l.quantity >= 99),
    },
    {
      id: 'budget-apocalypse',
      name: 'Budget Apocalypse',
      description: 'Place an order containing nothing but Nick.',
      unlocked: orders.some(o => {
        const paid = o.items.filter(l => l.price > 0)
        return paid.length > 0 && paid.every(l => l.itemCode === 'Nick')
      }),
    },
    {
      id: 'mutually-assured',
      name: 'Mutually Assured',
      description: 'Own both Little Boy and the Tsar Bomba.',
      unlocked: owned.has('LittleBoy') && owned.has('TsarBomba'),
    },
    {
      id: 'arms-race',
      name: 'Arms Race',
      description: 'Place 5 orders.',
      unlocked: orders.length >= 5,
    },
    {
      id: 'military-industrial-complex',
      name: 'Military-Industrial Complex',
      description: 'Spend $10,000,000 or more in total.',
      unlocked: totalSpend >= 10_000_000,
    },
    {
      id: 'peace-dividend',
      name: 'Peace Dividend',
      description: 'Use a coupon code.',
      unlocked: orders.some(o => o.couponCode),
    },
    {
      id: 'need-to-know',
      name: 'Need To Know',
      description: 'Acquire an asset that does not exist.',
      unlocked: paidLines.some(l => classifiedCodes.has(l.itemCode)),
    },
  ]
}

export const ACHIEVEMENT_COUNT = computeAchievements([], new Set()).length
