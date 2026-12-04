// Shared by the header meter (client) and the /defcon page (server). No database code here.

export type DefconLevel = 1 | 2 | 3 | 4 | 5

export const DEFCON_LEVELS: Record<
  DefconLevel,
  { label: string; minOrders: number; summary: string; directive: string; color: string; dot: string; text: string }
> = {
  5: {
    label: 'FADE OUT',
    minOrders: 0,
    summary: 'Lowest state of readiness. Global demand for ordnance is nil.',
    directive: 'Warehouse staff may nap. Coffee machine on standby.',
    color: 'text-cyan-glow border-cyan-glow/40',
    dot: 'bg-cyan-glow',
    text: 'text-cyan-glow',
  },
  4: {
    label: 'DOUBLE TAKE',
    minOrders: 1,
    summary: 'Increased intelligence watch. Someone, somewhere, bought something.',
    directive: 'Wake one (1) warehouse worker. Check the bubble wrap supply.',
    color: 'text-green-400 border-green-400/40',
    dot: 'bg-green-400',
    text: 'text-green-400',
  },
  3: {
    label: 'ROUND HOUSE',
    minOrders: 3,
    summary: 'Increase in force readiness. Orders are arriving faster than lunch.',
    directive: 'Couriers on 15-minute notice. Cancel the office party.',
    color: 'text-yellow-400 border-yellow-400/40',
    dot: 'bg-yellow-400',
    text: 'text-yellow-400',
  },
  2: {
    label: 'FAST PACE',
    minOrders: 6,
    summary: 'Next step to maximum readiness. The shipping printer is overheating.',
    directive: 'All hands on deck. Nobody touch the big red button.',
    color: 'text-orange-400 border-orange-400/50',
    dot: 'bg-orange-400',
    text: 'text-orange-400',
  },
  1: {
    label: 'COCKED PISTOL',
    minOrders: 10,
    summary: 'Maximum readiness. Demand exceeds containment.',
    directive: 'Seal the bunker. Someone touched the big red button.',
    color: 'text-crimson border-crimson animate-pulse-fast box-shadow-crimson',
    dot: 'bg-crimson',
    text: 'text-crimson',
  },
}

export function levelForOrders(orders: number): DefconLevel {
  return orders >= 10 ? 1 : orders >= 6 ? 2 : orders >= 3 ? 3 : orders >= 1 ? 4 : 5
}
