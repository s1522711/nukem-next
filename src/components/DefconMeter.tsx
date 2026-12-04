import type { Defcon } from '@/lib/defcon'

const LEVELS = {
  5: { label: 'FADE OUT', color: 'text-cyan-glow border-cyan-glow/40', dot: 'bg-cyan-glow' },
  4: { label: 'DOUBLE TAKE', color: 'text-green-400 border-green-400/40', dot: 'bg-green-400' },
  3: { label: 'ROUND HOUSE', color: 'text-yellow-400 border-yellow-400/40', dot: 'bg-yellow-400' },
  2: { label: 'FAST PACE', color: 'text-orange-400 border-orange-400/50', dot: 'bg-orange-400' },
  1: { label: 'COCKED PISTOL', color: 'text-crimson border-crimson animate-pulse-fast box-shadow-crimson', dot: 'bg-crimson' },
} as const

export function DefconMeter({ defcon }: { defcon: Defcon }) {
  const style = LEVELS[defcon.level]
  return (
    <div
      className={`flex shrink-0 items-center gap-2 border px-3 py-1 whitespace-nowrap font-mono text-xs tracking-widest uppercase ${style.color}`}
      title={`${defcon.ordersLast24h} acquisition${defcon.ordersLast24h === 1 ? '' : 's'} in the last 24 hours`}
    >
      <span className={`w-2 h-2 ${style.dot}`}></span>
      <span className="font-bold">DEFCON {defcon.level}</span>
      <span className="hidden xl:inline opacity-70">{'//'} {style.label}</span>
      {/* Pips: one lit per level of alert */}
      <span className="hidden sm:flex gap-0.5" aria-hidden>
        {[5, 4, 3, 2, 1].map(n => (
          <span key={n} className={`w-1.5 h-3 ${n >= defcon.level ? style.dot : 'bg-obsidian-border'}`}></span>
        ))}
      </span>
    </div>
  )
}
