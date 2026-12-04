'use client'

import { useActionState, useEffect, useRef, useState, useTransition } from 'react'
import { createCoupon, deleteCoupon, setCouponActive } from '@/app/actions/coupons'
import { SubmitButton } from './SubmitButton'

export type AdminCoupon = {
  id: number
  code: string
  description: string | null
  kind: 'PERCENT' | 'FIXED' | 'FREE_ITEM'
  value: number
  freeItemCode: string | null
  active: boolean
  maxUses: number | null
  uses: number
  expiresAt: string | null // ISO string
}

const inputClass = 'w-full bg-obsidian border border-obsidian-border px-3 py-2 text-cyan-glow font-mono text-sm focus:border-cyan-glow focus:outline-none'
const labelClass = 'block text-[10px] font-bold text-cyan-glow/70 mb-1 uppercase tracking-widest'

function describe(c: AdminCoupon, itemNames: Map<string, string>) {
  if (c.kind === 'PERCENT') return `${c.value}% off`
  if (c.kind === 'FIXED') return `$${c.value.toLocaleString()} off`
  return `Free ${c.freeItemCode ? itemNames.get(c.freeItemCode) ?? c.freeItemCode : '?'}`
}

function status(c: AdminCoupon) {
  if (!c.active) return { label: 'Disabled', className: 'text-slate-500 border-obsidian-border' }
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { label: 'Expired', className: 'text-orange-400 border-orange-400/50' }
  if (c.maxUses !== null && c.uses >= c.maxUses) return { label: 'Used up', className: 'text-orange-400 border-orange-400/50' }
  return { label: 'Live', className: 'text-green-400 border-green-500/50' }
}

function CouponRow({ coupon, itemNames }: { coupon: AdminCoupon; itemNames: Map<string, string> }) {
  const [isPending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const s = status(coupon)

  return (
    <tr className="hover:bg-cyan-glow/5 transition-colors">
      <td className="px-4 py-3 font-bold text-cyan-glow">{coupon.code}</td>
      <td className="px-4 py-3">
        <div>{describe(coupon, itemNames)}</div>
        {coupon.description && <div className="text-xs text-slate-500">{coupon.description}</div>}
      </td>
      <td className="px-4 py-3">{coupon.uses}{coupon.maxUses !== null ? ` / ${coupon.maxUses}` : ''}</td>
      <td className="px-4 py-3 text-slate-400">{coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString() : 'Never'}</td>
      <td className="px-4 py-3">
        <span className={`px-2 py-1 text-[10px] uppercase tracking-widest border ${s.className}`}>{s.label}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          <button
            disabled={isPending}
            onClick={() => startTransition(() => setCouponActive(coupon.id, !coupon.active))}
            className="px-3 py-1 border border-cyan-glow/30 text-cyan-glow hover:bg-cyan-glow/20 text-[10px] uppercase tracking-widest disabled:opacity-50"
          >
            {coupon.active ? 'Disable' : 'Enable'}
          </button>
          {confirmingDelete ? (
            <>
              <button
                disabled={isPending}
                onClick={() => startTransition(() => deleteCoupon(coupon.id))}
                className="px-3 py-1 border border-crimson text-crimson bg-crimson/20 text-[10px] uppercase tracking-widest disabled:opacity-50"
              >
                Confirm
              </button>
              <button onClick={() => setConfirmingDelete(false)} className="px-3 py-1 border border-slate-600 text-slate-400 text-[10px] uppercase tracking-widest">
                Abort
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmingDelete(true)}
              className="px-3 py-1 border border-crimson/30 text-crimson hover:bg-crimson/20 text-[10px] uppercase tracking-widest"
            >
              Purge
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

export function AdminCouponsManager({ coupons, items }: { coupons: AdminCoupon[]; items: { itemCode: string; itemName: string }[] }) {
  const [state, formAction] = useActionState(createCoupon, undefined)
  const [kind, setKind] = useState<AdminCoupon['kind']>('PERCENT')
  const formRef = useRef<HTMLFormElement>(null)
  const itemNames = new Map(items.map(i => [i.itemCode, i.itemName]))

  useEffect(() => {
    if (state?.success) formRef.current?.reset()
  }, [state])

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <span className="w-2 h-2 bg-cyan-glow box-shadow-cyan"></span>
        <h2 className="text-xl font-bold text-slate-200 tracking-widest uppercase">Discount Protocols</h2>
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border overflow-hidden overflow-x-auto tactical-border-sm mb-8">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="bg-obsidian-border/50 text-cyan-glow text-xs tracking-widest uppercase font-mono border-b border-cyan-glow/20">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Effect</th>
              <th className="px-4 py-3">Uses</th>
              <th className="px-4 py-3">Expires</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Directives</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-obsidian-border text-slate-300 font-mono text-sm">
            {coupons.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-cyan-glow/50 italic">[NO_PROTOCOLS_DEFINED]</td></tr>
            ) : (
              coupons.map(c => <CouponRow key={c.id} coupon={c} itemNames={itemNames} />)
            )}
          </tbody>
        </table>
      </div>

      <form ref={formRef} action={formAction} className="bg-obsidian-light/30 border border-obsidian-border p-6 tactical-border-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-widest">New Protocol</h3>

        {state?.error && (
          <div className="p-3 bg-crimson-dim border border-crimson text-crimson font-mono text-xs uppercase tracking-wider" aria-live="polite">[ERROR] {state.error}</div>
        )}
        {state?.success && (
          <div className="p-3 bg-green-500/10 border border-green-500/50 text-green-400 font-mono text-xs uppercase tracking-wider" aria-live="polite">[OK] {state.success}</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="coupon-code" className={labelClass}>Code</label>
            <input id="coupon-code" name="code" required maxLength={20} placeholder="FALLOUT10" className={`${inputClass} uppercase`} />
          </div>
          <div>
            <label htmlFor="coupon-kind" className={labelClass}>Type</label>
            <select id="coupon-kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value as AdminCoupon['kind'])} className={inputClass}>
              <option value="PERCENT">Percent off</option>
              <option value="FIXED">Fixed amount off</option>
              <option value="FREE_ITEM">Free item</option>
            </select>
          </div>
          {kind === 'FREE_ITEM' ? (
            <div>
              <label htmlFor="coupon-item" className={labelClass}>Free Item</label>
              <select id="coupon-item" name="freeItemCode" required className={inputClass} defaultValue="">
                <option value="" disabled>Select an asset...</option>
                {items.map(i => <option key={i.itemCode} value={i.itemCode}>{i.itemName}</option>)}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="coupon-value" className={labelClass}>{kind === 'PERCENT' ? 'Percent Off (1-100)' : 'Amount Off ($)'}</label>
              <input id="coupon-value" name="value" type="number" required min={kind === 'PERCENT' ? 1 : 0.01} max={kind === 'PERCENT' ? 100 : undefined} step="any" className={inputClass} />
            </div>
          )}
          <div className="md:col-span-3">
            <label htmlFor="coupon-description" className={labelClass}>Description (optional)</label>
            <input id="coupon-description" name="description" maxLength={100} placeholder="10% off your entire arsenal" className={inputClass} />
          </div>
          <div>
            <label htmlFor="coupon-max" className={labelClass}>Max Uses (blank = unlimited)</label>
            <input id="coupon-max" name="maxUses" type="number" min={1} step={1} className={inputClass} />
          </div>
          <div>
            <label htmlFor="coupon-expires" className={labelClass}>Expires (blank = never)</label>
            <input id="coupon-expires" name="expiresAt" type="datetime-local" className={inputClass} />
          </div>
          <div className="flex items-end">
            <SubmitButton loadingText="Encoding..." className="w-full py-2 border border-cyan-glow text-cyan-glow bg-cyan-glow/10 hover:bg-cyan-glow hover:text-obsidian font-bold uppercase tracking-widest text-xs transition-colors">
              Create Protocol
            </SubmitButton>
          </div>
        </div>
      </form>
    </div>
  )
}
