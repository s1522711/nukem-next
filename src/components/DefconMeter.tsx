import Link from 'next/link'
import type { Defcon } from '@/lib/defcon'
import { DEFCON_LEVELS } from '@/lib/defconLevels'

export function DefconMeter({ defcon }: { defcon: Defcon }) {
  const style = DEFCON_LEVELS[defcon.level]
  return (
    <Link
      href="/defcon"
      className={`flex shrink-0 items-center gap-2 border px-3 py-1 whitespace-nowrap font-mono text-xs tracking-widest uppercase hover:bg-white/5 transition-colors ${style.color}`}
      title={`${defcon.override ? 'Level set manually by command. ' : ''}${defcon.ordersLast24h} acquisition${defcon.ordersLast24h === 1 ? '' : 's'} in the last 24 hours. Click for the readiness report.`}
    >
      <span className={`w-2 h-2 ${style.dot}`}></span>
      <span className="font-bold">DEFCON {defcon.level}</span>
      {defcon.override && <span className="text-[9px] border border-current px-1 leading-tight opacity-80">MAN</span>}
      <span className="hidden xl:inline opacity-70">{'//'} {style.label}</span>
      {/* Pips: one lit per level of alert */}
      <span className="hidden sm:flex gap-0.5" aria-hidden>
        {[5, 4, 3, 2, 1].map(n => (
          <span key={n} className={`w-1.5 h-3 ${n >= defcon.level ? style.dot : 'bg-obsidian-border'}`}></span>
        ))}
      </span>
    </Link>
  )
}
