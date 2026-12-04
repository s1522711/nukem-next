'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { deleteReview } from '@/app/actions/reviews'

export type AdminReview = {
  id: number
  itemCode: string
  itemName: string
  username: string
  verified: boolean
  blastRadius: number
  subtlety: number
  body: string
  updatedAt: string // ISO string
}

function ReviewRow({ review }: { review: AdminReview }) {
  const [isPending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)

  return (
    <tr className="hover:bg-cyan-glow/5 transition-colors align-top">
      <td className="px-4 py-3">
        <Link href={`/productPage?itemCode=${encodeURIComponent(review.itemCode)}`} className="text-cyan-glow hover:underline">
          {review.itemName}
        </Link>
      </td>
      <td className="px-4 py-3">
        <div className="font-bold">{review.username}</div>
        {review.verified && <div className="text-[10px] text-green-400 tracking-widest uppercase">Verified</div>}
      </td>
      <td className="px-4 py-3 text-xs">
        <div>Blast <span className="text-crimson">{review.blastRadius}/5</span></div>
        <div>Subtle <span className="text-crimson">{review.subtlety}/5</span></div>
      </td>
      <td className="px-4 py-3 whitespace-normal min-w-64 max-w-md text-slate-400 break-words">{review.body}</td>
      <td className="px-4 py-3 text-slate-500 text-xs">{new Date(review.updatedAt).toLocaleDateString()}</td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          {confirming ? (
            <>
              <button
                disabled={isPending}
                onClick={() => startTransition(() => deleteReview(review.id))}
                className="px-3 py-1 border border-crimson text-crimson bg-crimson/20 text-[10px] uppercase tracking-widest disabled:opacity-50"
              >
                {isPending ? 'Redacting...' : 'Confirm'}
              </button>
              <button onClick={() => setConfirming(false)} className="px-3 py-1 border border-slate-600 text-slate-400 text-[10px] uppercase tracking-widest">
                Abort
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="px-3 py-1 border border-crimson/30 text-crimson hover:bg-crimson/20 text-[10px] uppercase tracking-widest"
            >
              Redact
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

export function AdminReviewsManager({ reviews }: { reviews: AdminReview[] }) {
  const [itemFilter, setItemFilter] = useState('')
  const [query, setQuery] = useState('')

  const items = [...new Map(reviews.map(r => [r.itemCode, r.itemName])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const q = query.trim().toLowerCase()
  const shown = reviews.filter(
    r => (!itemFilter || r.itemCode === itemFilter) && (!q || r.body.toLowerCase().includes(q) || r.username.toLowerCase().includes(q)),
  )

  const inputClass = 'bg-obsidian border border-obsidian-border px-3 py-2 text-cyan-glow font-mono text-sm focus:border-cyan-glow focus:outline-none'

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 bg-cyan-glow box-shadow-cyan"></span>
          <h2 className="text-xl font-bold text-slate-200 tracking-widest uppercase">Field Report Oversight</h2>
          <span className="text-xs text-slate-500 font-mono">({reviews.length})</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="sr-only" htmlFor="review-filter-item">Filter by asset</label>
          <select id="review-filter-item" value={itemFilter} onChange={e => setItemFilter(e.target.value)} className={inputClass}>
            <option value="">All assets</option>
            {items.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
          <label className="sr-only" htmlFor="review-filter-text">Search reports</label>
          <input id="review-filter-text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search text or operative" className={inputClass} />
        </div>
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border overflow-hidden overflow-x-auto tactical-border-sm">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="bg-obsidian-border/50 text-cyan-glow text-xs tracking-widest uppercase font-mono border-b border-cyan-glow/20">
            <tr>
              <th className="px-4 py-3">Asset</th>
              <th className="px-4 py-3">Operative</th>
              <th className="px-4 py-3">Ratings</th>
              <th className="px-4 py-3">Report</th>
              <th className="px-4 py-3">Filed</th>
              <th className="px-4 py-3 text-right">Directives</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-obsidian-border text-slate-300 font-mono text-sm">
            {shown.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-cyan-glow/50 italic">{reviews.length === 0 ? '[NO_REPORTS_FILED]' : '[NO_MATCHING_REPORTS]'}</td></tr>
            ) : (
              shown.map(r => <ReviewRow key={r.id} review={r} />)
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
