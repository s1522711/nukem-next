'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { createPortal } from 'react-dom'
import { useIsClient } from '@/lib/useIsClient'
import { resetDefcon, setDefconLevel } from '@/app/actions/defcon'
import { DEFCON_LEVELS, type DefconLevel } from '@/lib/defconLevels'

type Pending = { kind: 'set'; level: DefconLevel | null } | { kind: 'reset' }

const LEVELS: DefconLevel[] = [5, 4, 3, 2, 1]

export function AdminDefconControl({
  level,
  override,
  automaticLevel,
  ordersCounted,
}: {
  level: DefconLevel
  override: boolean
  automaticLevel: DefconLevel
  ordersCounted: number
}) {
  const [pending, setPending] = useState<Pending | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const mounted = useIsClient()
  const confirmRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    if (!isPending) setPending(null)
  }

  // Focus the confirm button when a modal opens; Escape cancels.
  useEffect(() => {
    if (!pending) return
    confirmRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPending(p => (isPending ? p : null))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pending, isPending])

  const execute = () => {
    if (!pending) return
    setError(null)
    startTransition(async () => {
      try {
        if (pending.kind === 'reset') {
          await resetDefcon()
          setDone('Stand-down complete. Count restarted, DEFCON 5.')
        } else {
          await setDefconLevel(pending.level)
          setDone(pending.level === null ? 'Automatic control restored.' : `DEFCON ${pending.level} set by command.`)
        }
        setPending(null)
      } catch (e) {
        console.error(e)
        setError('Directive failed. Try again.')
      }
    })
  }

  const current = DEFCON_LEVELS[level]
  const isReset = pending?.kind === 'reset'
  const target = pending?.kind === 'set' ? pending.level : null
  const targetInfo = target !== null ? DEFCON_LEVELS[target] : null

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <span className="w-2 h-2 bg-cyan-glow box-shadow-cyan"></span>
        <h2 className="text-xl font-bold text-slate-200 tracking-widest uppercase">Threat Condition Control</h2>
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border p-6 tactical-border-sm space-y-6">
        <div className="flex flex-wrap items-center gap-6 font-mono">
          <div className={`text-4xl font-bold tracking-widest ${current.text}`}>DEFCON {level}</div>
          <div className="text-sm space-y-1">
            <div className={`${current.text} tracking-widest uppercase`}>{current.label}</div>
            <div className="text-slate-400 text-xs">
              {override
                ? `Manual override. Order volume alone: DEFCON ${automaticLevel}.`
                : 'Automatic, following order volume.'}{' '}
              {ordersCounted} order{ordersCounted === 1 ? '' : 's'} counted.
            </div>
          </div>
        </div>

        {done && (
          <div className="p-3 bg-green-500/10 border border-green-500/50 text-green-400 font-mono text-xs uppercase tracking-wider" aria-live="polite">
            [OK] {done}
          </div>
        )}

        <div>
          <div className="text-[10px] font-bold text-cyan-glow/70 mb-2 uppercase tracking-widest">Set condition</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setDone(null); setPending({ kind: 'set', level: null }) }}
              disabled={!override}
              className="px-4 py-2 border border-cyan-glow/40 text-cyan-glow hover:bg-cyan-glow/15 text-xs font-bold uppercase tracking-widest disabled:opacity-40 disabled:hover:bg-transparent"
              title={override ? 'Return control to order volume' : 'Already automatic'}
              aria-label="Return to automatic control"
            >
              Auto
            </button>
            {LEVELS.map(l => {
              const info = DEFCON_LEVELS[l]
              const active = override && l === level
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => { setDone(null); setPending({ kind: 'set', level: l }) }}
                  disabled={active}
                  aria-pressed={active}
                  className={`px-4 py-2 border text-xs font-bold uppercase tracking-widest transition-colors ${info.text} ${active ? 'border-current bg-white/10' : 'border-obsidian-border hover:border-current hover:bg-white/5'} disabled:cursor-default`}
                  title={info.label}
                  aria-label={`Set DEFCON ${l}, ${info.label}`}
                >
                  {l}
                </button>
              )
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-obsidian-border flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500 font-mono max-w-xl">
            Reset clears any manual level and restarts the 24-hour order count from now. Orders themselves are not deleted.
          </p>
          <button
            type="button"
            onClick={() => { setDone(null); setPending({ kind: 'reset' }) }}
            className="px-5 py-2 border border-crimson/50 text-crimson hover:bg-crimson/20 hover:border-crimson text-xs font-bold uppercase tracking-widest"
          >
            Reset DEFCON
          </button>
        </div>
      </div>

      {mounted && createPortal(
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-all duration-300 ${pending ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
          onClick={close}
          aria-hidden={!pending}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="defcon-modal-title"
            onClick={e => e.stopPropagation()}
            className={`bg-obsidian border p-6 max-w-md w-full tactical-border relative transform transition-all duration-300 ${isReset ? 'border-crimson/60' : 'border-cyan-glow/50 box-shadow-cyan'} ${pending ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}
          >
            <h3 id="defcon-modal-title" className={`text-xl font-bold uppercase tracking-widest mb-4 ${isReset ? 'text-crimson' : targetInfo ? targetInfo.text : 'text-cyan-glow'}`}>
              {isReset ? 'Confirm Stand-Down' : target !== null ? `Confirm DEFCON ${target}` : 'Confirm Automatic Control'}
            </h3>

            <p className="text-slate-300 mb-4 font-mono text-sm leading-relaxed">
              {isReset ? (
                <>Clear any manual level and restart the order count from now? The meter drops to <span className="font-bold text-white">DEFCON 5</span> and climbs again as new orders arrive.</>
              ) : target !== null && targetInfo ? (
                <>Lock the meter at <span className={`font-bold ${targetInfo.text}`}>DEFCON {target} {'//'} {targetInfo.label}</span>? It will stay there, whatever the order volume, until you change it or reset.</>
              ) : (
                <>Release the manual override? The meter will follow order volume again (currently <span className="font-bold text-white">DEFCON {automaticLevel}</span>).</>
              )}
            </p>
            <p className="text-slate-500 mb-8 font-mono text-xs">Every visitor sees the change in the header immediately.</p>

            {error && (
              <div className="mb-4 p-3 bg-crimson-dim border border-crimson text-crimson font-mono text-xs uppercase tracking-wider" aria-live="polite">[ERROR] {error}</div>
            )}

            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={close}
                disabled={isPending}
                className="px-4 py-2 border border-slate-600 text-slate-400 hover:text-white hover:border-white hover:bg-slate-800 uppercase tracking-widest text-xs transition-all disabled:opacity-50"
              >
                Abort
              </button>
              <button
                ref={confirmRef}
                type="button"
                onClick={execute}
                disabled={isPending}
                className={`px-4 py-2 border uppercase tracking-widest text-xs transition-all flex items-center gap-2 disabled:opacity-50 ${isReset ? 'border-crimson text-crimson hover:bg-crimson/20' : 'border-cyan-glow text-cyan-glow hover:bg-cyan-glow/20'}`}
              >
                {isPending ? (
                  <>
                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                    Processing...
                  </>
                ) : 'Execute'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
