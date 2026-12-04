'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { grantClassifiedClearance } from '@/app/actions/classified'

const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

// ↑↑↓↓←→←→BA anywhere on the site: shake the screen and unlock a classified product.
export function KonamiCode() {
  const router = useRouter()

  useEffect(() => {
    let progress = 0

    const onKeyDown = async (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return

      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (key === SEQUENCE[progress]) {
        progress++
      } else {
        progress = key === SEQUENCE[0] ? 1 : 0
      }
      if (progress < SEQUENCE.length) return
      progress = 0

      document.body.classList.remove('animate-shake')
      void document.body.offsetWidth // restart the animation if it already ran
      document.body.classList.add('animate-shake')
      setTimeout(() => document.body.classList.remove('animate-shake'), 1100)

      const boom = new Audio('/mp3/explosion.mp3')
      boom.volume = 0.4
      boom.play().catch(() => {}) // autoplay can be blocked; the shake still happens

      const { itemCode } = await grantClassifiedClearance()
      if (itemCode) {
        router.push(`/productPage?itemCode=${encodeURIComponent(itemCode)}`)
        router.refresh()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [router])

  return null
}
