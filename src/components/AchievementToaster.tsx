'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { markAchievementsSeen } from '@/app/actions/achievements'

type Toast = { id: number; name: string; description: string }

const VISIBLE_MS = 8000

// Pops up a notice for each newly unlocked achievement, then marks them as seen.
export function AchievementToaster({ achievements }: { achievements: Toast[] }) {
  const [dismissed, setDismissed] = useState<Set<number>>(() => new Set())
  const reported = useRef<Set<number>>(new Set())

  useEffect(() => {
    const fresh = achievements.filter(a => !reported.current.has(a.id))
    if (fresh.length === 0) return
    fresh.forEach(a => reported.current.add(a.id))
    markAchievementsSeen(fresh.map(a => a.id)).catch(() => {})

    const timers = fresh.map((a, i) =>
      setTimeout(() => setDismissed(prev => new Set(prev).add(a.id)), VISIBLE_MS + i * 1500),
    )
    return () => timers.forEach(clearTimeout)
  }, [achievements])

  const visible = achievements.filter(a => !dismissed.has(a.id))
  if (visible.length === 0) return null

  return (
    <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-3 w-[min(22rem,calc(100vw-3rem))]" aria-live="polite">
      {visible.map(a => (
        <div
          key={a.id}
          role="status"
          className="relative bg-obsidian border border-cyan-glow p-4 tactical-border-sm box-shadow-cyan animate-fade-in font-mono"
        >
          <button
            type="button"
            onClick={() => setDismissed(prev => new Set(prev).add(a.id))}
            className="absolute top-2 right-3 text-slate-500 hover:text-cyan-glow text-xs"
            aria-label={`Dismiss ${a.name}`}
          >
            ✕
          </button>
          <div className="flex items-center gap-2 text-[10px] text-cyan-glow/70 tracking-[0.3em] uppercase mb-1">
            <span className="w-2 h-2 bg-cyan-glow animate-pulse-fast"></span>
            Commendation Unlocked
          </div>
          <div className="text-cyan-glow font-bold tracking-widest uppercase">{a.name}</div>
          <p className="text-xs text-slate-400 mt-1">{a.description}</p>
          <Link href="/usercp" className="inline-block mt-2 text-[10px] text-slate-500 hover:text-cyan-glow uppercase tracking-widest">
            View dossier →
          </Link>
        </div>
      ))}
    </div>
  )
}
