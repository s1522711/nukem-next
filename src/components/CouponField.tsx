'use client'

import { useState } from 'react'
import { previewCoupon } from '@/app/actions/checkout'

export type AppliedCoupon = { code: string; label: string; discount: number; freeItemName?: string }

// Lets the user check a coupon before paying. Only the code is submitted;
// the server recalculates the discount when the order is placed.
export function CouponField({
  subtotal,
  applied,
  onChange,
}: {
  subtotal: number
  applied: AppliedCoupon | null
  onChange: (coupon: AppliedCoupon | null) => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  const apply = async () => {
    if (!code.trim()) return
    setChecking(true)
    setError(null)
    const result = await previewCoupon(code, subtotal)
    setChecking(false)
    if (result.error || result.label === undefined) {
      setError(result.error ?? 'Invalid coupon')
      onChange(null)
      return
    }
    onChange({ code: code.trim().toUpperCase(), label: result.label, discount: result.discount ?? 0, freeItemName: result.freeItemName })
  }

  return (
    <div className="space-y-2">
      <label htmlFor="coupon" className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Coupon Code</label>
      {applied ? (
        <div className="flex items-center justify-between border border-green-500/50 bg-green-500/10 px-4 py-3 font-mono text-sm">
          <span className="text-green-400 tracking-widest uppercase">
            {applied.code} {'//'} {applied.label}
          </span>
          <button type="button" onClick={() => { onChange(null); setCode('') }} className="text-xs text-slate-400 hover:text-crimson uppercase tracking-widest">
            Remove
          </button>
          <input type="hidden" name="couponCode" value={applied.code} />
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            id="coupon"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault() // don't submit the payment form
                apply()
              }
            }}
            placeholder="FALLOUT10"
            maxLength={20}
            className="flex-1 bg-obsidian border border-obsidian-border px-4 py-3 text-cyan-glow font-mono uppercase focus:border-cyan-glow focus:outline-none"
          />
          <button
            type="button"
            onClick={apply}
            disabled={checking || !code.trim()}
            className="px-5 border border-cyan-glow/50 text-cyan-glow text-xs font-bold uppercase tracking-widest hover:bg-cyan-glow/10 disabled:opacity-50"
          >
            {checking ? 'Checking...' : 'Apply'}
          </button>
        </div>
      )}
      {error && <p className="text-crimson font-mono text-xs uppercase tracking-wider" aria-live="polite">[ERROR] {error}</p>}
    </div>
  )
}
