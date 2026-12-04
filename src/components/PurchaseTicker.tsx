import { prisma } from '@/lib/prisma'
import { timeAgo } from '@/lib/timeAgo'

// Scrolling feed of recent orders. Anonymous: only country, first item and time.
export async function PurchaseTicker() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: 12,
    select: { id: true, country: true, createdAt: true, items: { select: { itemCode: true, itemName: true, quantity: true } } },
  })
  if (orders.length === 0) return null

  const classifiedCodes = new Set(
    (await prisma.item.findMany({ where: { classified: true }, select: { itemCode: true } })).map(i => i.itemCode),
  )

  const messages = orders.map(order => {
    const [first, ...rest] = order.items
    if (!first) return null
    const name = classifiedCodes.has(first.itemCode) ? '[REDACTED]' : first.itemName.toUpperCase()
    const more = rest.length > 0 ? ` +${rest.length} MORE` : ''
    return {
      id: order.id,
      text: `AN OPERATIVE IN SECTOR ${order.country} JUST ACQUIRED ${first.quantity}x ${name}${more}`,
      when: timeAgo(order.createdAt).toUpperCase(),
    }
  }).filter(m => m !== null)

  const strip = (copy: number) => (
    <div className="flex shrink-0 items-center" aria-hidden={copy === 1}>
      {messages.map(m => (
        <span key={`${copy}-${m.id}`} className="flex items-center gap-3 px-8 whitespace-nowrap">
          <span className="w-1.5 h-1.5 bg-crimson animate-pulse-fast"></span>
          <span className="text-slate-300">{m.text}</span>
          <span className="text-cyan-glow/50">{'//'} {m.when}</span>
        </span>
      ))}
    </div>
  )

  return (
    <div className="border-y border-obsidian-border bg-obsidian-light/60 overflow-hidden font-mono text-xs tracking-widest">
      <div className="flex items-center">
        <div className="shrink-0 z-10 bg-crimson text-obsidian font-bold px-4 py-2 uppercase">Live Feed</div>
        <div className="overflow-hidden flex-1">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused] py-2">
            {strip(0)}
            {strip(1)}
          </div>
        </div>
      </div>
    </div>
  )
}
