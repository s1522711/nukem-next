'use client'

import { ViewTransition } from 'react'
import { usePathname } from 'next/navigation'

// Keyed by pathname, so only real route changes animate: the old page glitches out
// and the new one scans in (see the view-transition rules in globals.css).
// Form submissions and refreshes on the same page are updates, which `default="none"` skips.
export function PageTransition({ children, transitionKey }: { children: React.ReactNode; transitionKey?: string }) {
  const pathname = usePathname()
  return (
    <ViewTransition key={transitionKey ?? pathname} enter="cyber-in" exit="cyber-out" default="none">
      {children}
    </ViewTransition>
  )
}

// A cyan line that sweeps down the screen while a page scans in. It sits just above the
// viewport so it's never visible on its own; during a transition its snapshot is animated.
export function TransitionScanline() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 -top-2 h-[2px] bg-cyan-glow shadow-[0_0_12px_3px_rgba(0,240,255,0.7)]"
      style={{ viewTransitionName: 'scanline' }}
    />
  )
}
