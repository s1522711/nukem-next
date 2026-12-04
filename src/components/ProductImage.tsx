'use client'

import { useState } from 'react'

// <img> with a pulsing placeholder while loading and a fallback if it fails.
// The parent must be `relative` so the placeholder can cover it.
export function ProductImage({ src, alt, className = '' }: { src: string | null; alt: string; className?: string }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error')

  return (
    <>
      {status !== 'loaded' && (
        <div
          aria-hidden
          className={`absolute inset-0 flex items-center justify-center bg-obsidian-border/60 ${status === 'loading' ? 'animate-pulse' : ''}`}
        >
          {status === 'error' && (
            <span className="font-mono text-xs tracking-widest text-cyan-glow/40 uppercase">[NO_SCHEMATIC]</span>
          )}
        </div>
      )}
      {src && status !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          // Images already in the browser cache can finish loading before React
          // attaches onLoad, so also check `complete` when the element mounts.
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0) setStatus('loaded')
          }}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`relative ${className} ${status === 'loaded' ? '' : 'opacity-0!'}`}
        />
      )}
    </>
  )
}
