'use client'

import { useEffect, useRef, useState } from 'react'

const WINDOW_MS = 1000

const currentTime = () => Date.now()

type Key = 'A' | 'B'

// Two-person rule: both keys must be turned within one second of each other.
// The timestamps are submitted with the form and checked again on the server.
export function TwoKeyLaunch({ onArmedChange }: { onArmedChange: (armed: boolean) => void }) {
  const [turnedAt, setTurnedAt] = useState<Record<Key, number | null>>({ A: null, B: null })
  const [message, setMessage] = useState<string | null>(null)
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const armed = turnedAt.A !== null && turnedAt.B !== null && Math.abs(turnedAt.A - turnedAt.B) <= WINDOW_MS

  useEffect(() => {
    onArmedChange(armed)
  }, [armed, onArmedChange])

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current)
  }, [])

  const turn = (key: Key) => {
    if (armed || turnedAt[key] !== null) return
    const now = currentTime()
    const other = key === 'A' ? turnedAt.B : turnedAt.A
    setMessage(null)
    setTurnedAt(prev => ({ ...prev, [key]: now }))

    if (other === null) {
      // First key: the partner has one second to turn theirs.
      resetTimer.current = setTimeout(() => {
        setTurnedAt({ A: null, B: null })
        setMessage('SYNC FAILURE: Keys must be turned within one second. Both keys reset.')
      }, WINDOW_MS)
    } else if (resetTimer.current) {
      clearTimeout(resetTimer.current)
      resetTimer.current = null
    }
  }

  const keySwitch = (key: Key, role: string) => {
    const isTurned = turnedAt[key] !== null
    return (
      <button
        type="button"
        onClick={() => turn(key)}
        disabled={armed}
        aria-pressed={isTurned}
        className={`flex-1 flex flex-col items-center gap-3 p-5 border tactical-border-sm transition-colors ${isTurned ? 'border-crimson bg-crimson/15' : 'border-obsidian-border bg-obsidian hover:border-crimson/60'}`}
      >
        <span className="text-[10px] text-slate-400 tracking-[0.3em] uppercase">Key {key} {'//'} {role}</span>
        <span className="relative w-16 h-16 rounded-full border-2 border-slate-500 bg-obsidian-light flex items-center justify-center">
          <span
            className={`block w-2 h-10 bg-slate-300 rounded-sm transition-transform duration-200 ${isTurned ? 'rotate-90 bg-crimson' : 'rotate-0'}`}
          ></span>
        </span>
        <span className={`text-xs font-bold tracking-widest uppercase ${isTurned ? 'text-crimson' : 'text-slate-500'}`}>
          {isTurned ? 'Turned' : 'Safe'}
        </span>
      </button>
    )
  }

  return (
    <div className="border border-crimson/50 bg-crimson-dim/30 p-6 tactical-border-sm space-y-4">
      <div className="flex items-center gap-3">
        <span className="w-2 h-2 bg-crimson animate-pulse-fast"></span>
        <h3 className="text-lg font-bold text-crimson tracking-widest uppercase">Two-Person Rule</h3>
      </div>
      <p className="text-xs text-slate-400 font-mono leading-relaxed">
        Your manifest contains high-yield ordnance. Both launch officers must turn their keys within one second of each other to authorize this transfer.
      </p>

      <div className="flex gap-4">
        {keySwitch('A', 'Commander')}
        {keySwitch('B', 'Deputy')}
      </div>

      <input type="hidden" name="keyA" value={turnedAt.A ?? ''} />
      <input type="hidden" name="keyB" value={turnedAt.B ?? ''} />

      <div aria-live="polite" className="font-mono text-xs tracking-widest uppercase min-h-4">
        {armed ? (
          <span className="text-green-400 font-bold">Authorization confirmed. Transfer armed.</span>
        ) : message ? (
          <span className="text-crimson">{message}</span>
        ) : null}
      </div>
    </div>
  )
}
