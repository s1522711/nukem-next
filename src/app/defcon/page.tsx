import type { Metadata } from 'next'
import Link from 'next/link'
import { getDefconReport } from '@/lib/defcon'
import { DEFCON_LEVELS, type DefconLevel } from '@/lib/defconLevels'

export const metadata: Metadata = {
  title: 'DEFCON Readiness Report // NUKEM COMMAND',
}

const LADDER: DefconLevel[] = [5, 4, 3, 2, 1]

const utcTime = (ms: number, withDay = false) =>
  new Date(ms).toLocaleString('en-US', {
    ...(withDay && { month: 'short', day: 'numeric' }),
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  })

export default async function DefconPage() {
  const report = await getDefconReport()
  const current = DEFCON_LEVELS[report.level]
  // Escalation is about order volume, so it uses the automatic level even under an override.
  const next = report.automaticLevel > 1 ? DEFCON_LEVELS[(report.automaticLevel - 1) as DefconLevel] : null
  const ordersToEscalate = next ? next.minOrders - report.ordersLast24h : 0
  const peak = Math.max(1, ...report.hourly.map(h => h.orders))

  return (
    <div className="container mx-auto px-4 py-16 max-w-6xl animate-fade-in">
      <div className="flex items-center gap-4 mb-12 border-b-2 border-cyan-glow/50 pb-4">
        <div className={`w-4 h-4 ${current.dot} animate-pulse-fast tactical-border-sm`}></div>
        <h1 className="text-3xl font-bold text-slate-100 tracking-[0.2em] uppercase">Readiness Report</h1>
      </div>

      {/* Current level */}
      <section className={`border-2 p-8 md:p-12 tactical-border mb-12 bg-obsidian-light/50 backdrop-blur-md ${current.color}`}>
        <div className="flex flex-col md:flex-row md:items-center gap-8">
          <div className="text-center md:text-left">
            <div className="text-xs tracking-[0.4em] text-slate-400 uppercase mb-2">Current Condition</div>
            {report.override && (
              <div className="inline-block mb-3 px-2 py-1 border border-current text-[10px] tracking-[0.3em] uppercase">
                Manual override {'//'} set by command
              </div>
            )}
            <div className={`text-7xl md:text-8xl font-bold tracking-widest ${current.text}`}>DEFCON {report.level}</div>
            <div className={`text-xl tracking-[0.3em] uppercase mt-2 ${current.text}`}>{current.label}</div>
          </div>
          <div className="flex-1 font-mono space-y-4 md:border-l md:border-current/30 md:pl-8">
            <p className="text-slate-200 text-lg leading-relaxed">{current.summary}</p>
            <p className="text-slate-400 text-sm"><span className="text-slate-500 tracking-widest uppercase text-xs">Standing directive:</span> {current.directive}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-obsidian-border text-sm">
              <div>
                <div className="text-[10px] tracking-widest text-slate-500 uppercase">Acquisitions (24h)</div>
                <div className="text-lg font-bold text-slate-100">{report.ordersLast24h}</div>
              </div>
              <div>
                <div className="text-[10px] tracking-widest text-slate-500 uppercase">To escalate</div>
                <div className="text-lg font-bold text-slate-100">
                  {report.override ? 'LOCKED' : next ? `${ordersToEscalate} order${ordersToEscalate === 1 ? '' : 's'}` : 'MAXED OUT'}
                </div>
              </div>
              <div>
                <div className="text-[10px] tracking-widest text-slate-500 uppercase">Level may drop at</div>
                <div className="text-lg font-bold text-slate-100">
                  {report.nextDeescalationAt ? `${utcTime(report.nextDeescalationAt, true)} UTC` : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-12">
        {/* Level ladder */}
        <section className="lg:col-span-3 bg-obsidian-light/50 border border-obsidian-border p-6 tactical-border-sm">
          <h2 className="text-lg font-bold text-slate-200 tracking-widest uppercase mb-6">Alert Ladder</h2>
          <ol className="space-y-3">
            {LADDER.map(level => {
              const info = DEFCON_LEVELS[level]
              const isCurrent = level === report.level
              const nextUp = level > 1 ? DEFCON_LEVELS[(level - 1) as DefconLevel].minOrders - 1 : null
              const range = nextUp === null ? `${info.minOrders}+` : info.minOrders === nextUp ? `${info.minOrders}` : `${info.minOrders}–${nextUp}`
              return (
                <li
                  key={level}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex gap-4 items-start p-4 border font-mono transition-colors ${isCurrent ? `${info.color.replace('animate-pulse-fast', '')} bg-white/5` : 'border-obsidian-border opacity-60'}`}
                >
                  <div className={`shrink-0 w-14 h-14 flex items-center justify-center border-2 text-2xl font-bold ${isCurrent ? info.text : 'text-slate-500'} border-current`}>
                    {level}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className={`font-bold tracking-widest uppercase ${isCurrent ? info.text : 'text-slate-300'}`}>{info.label}</span>
                      <span className="text-[10px] text-slate-500 tracking-widest uppercase">{range} orders / 24h</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{info.summary}</p>
                    {isCurrent && <p className="text-[10px] text-slate-500 mt-2 tracking-widest uppercase">◄ You are here</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        <div className="lg:col-span-2 space-y-8">
          {/* Hourly activity */}
          <section className="bg-obsidian-light/50 border border-obsidian-border p-6 tactical-border-sm">
            <h2 className="text-lg font-bold text-slate-200 tracking-widest uppercase mb-1">Activity (24h)</h2>
            <p className="text-[10px] text-slate-500 tracking-widest uppercase mb-6">Acquisitions per hour, UTC</p>
            <div className="flex items-end gap-[3px] h-40" role="img" aria-label={`${report.ordersLast24h} acquisitions in the last 24 hours, at most ${peak} in one hour`}>
              {report.hourly.map(h => (
                <div key={h.start} className="flex-1 h-full flex items-end" title={`${utcTime(h.start)} UTC: ${h.orders} order${h.orders === 1 ? '' : 's'}`}>
                  <div
                    className={`w-full ${h.orders > 0 ? current.dot : 'bg-obsidian-border'}`}
                    style={{ height: h.orders > 0 ? `${Math.max(6, (h.orders / peak) * 100)}%` : '2px' }}
                  ></div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2">
              <span>{utcTime(report.hourly[0].start)}</span>
              <span>{utcTime(report.hourly[12].start)}</span>
              <span>NOW</span>
            </div>
          </section>

          {/* Top assets */}
          <section className="bg-obsidian-light/50 border border-obsidian-border p-6 tactical-border-sm">
            <h2 className="text-lg font-bold text-slate-200 tracking-widest uppercase mb-6">Most Requisitioned (24h)</h2>
            {report.topAssets.length === 0 ? (
              <p className="text-cyan-glow/50 italic font-mono text-sm">[ALL_QUIET]</p>
            ) : (
              <ol className="space-y-3 font-mono text-sm">
                {report.topAssets.map((a, i) => (
                  <li key={a.itemName} className="flex items-center justify-between gap-4 border-b border-obsidian-border pb-2">
                    <span className="text-slate-300 uppercase tracking-wider truncate">
                      <span className="text-slate-500 mr-3">{String(i + 1).padStart(2, '0')}</span>
                      {a.itemName}
                    </span>
                    <span className={`${current.text} font-bold`}>×{a.quantity}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      <p className="text-center font-mono text-xs text-slate-500 tracking-widest uppercase">
        {report.override
          ? `The alert level has been set by command. Order volume alone would put it at DEFCON ${report.automaticLevel}.`
          : 'The alert level follows the number of acquisitions in the last 24 hours.'}
        {report.resetAt && ` Count reset by command at ${utcTime(report.resetAt, true)} UTC.`}{' '}
        <Link href="/" className="text-cyan-glow hover:underline">Do your part →</Link>
      </p>
    </div>
  )
}
