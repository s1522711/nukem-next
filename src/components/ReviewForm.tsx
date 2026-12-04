'use client'

import { useActionState, useState, useTransition } from 'react'
import { deleteReview, saveReview } from '@/app/actions/reviews'
import { SubmitButton } from './SubmitButton'

const SCALES = {
  blastRadius: { label: 'Blast Radius', low: 'Firecracker', high: 'Continental' },
  subtlety: { label: 'Subtlety', low: 'Everyone noticed', high: 'Nobody suspects a thing' },
} as const

function RatingPicker({ name, defaultValue }: { name: keyof typeof SCALES; defaultValue: number }) {
  const [value, setValue] = useState(defaultValue)
  const scale = SCALES[name]
  return (
    <fieldset>
      <legend className="block text-[10px] font-bold text-cyan-glow/70 mb-2 uppercase tracking-widest">{scale.label}</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(n => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => setValue(n)} className="sr-only peer" />
            <span
              className={`block w-9 h-9 border text-center leading-9 font-mono text-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-cyan-glow ${n <= value ? 'border-crimson bg-crimson/20 text-crimson' : 'border-obsidian-border text-slate-600 hover:border-crimson/50'}`}
              aria-hidden="true"
            >
              ☢
            </span>
            <span className="sr-only">{n} of 5</span>
          </label>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1 w-[13.5rem]">
        <span>{scale.low}</span>
        <span>{scale.high}</span>
      </div>
    </fieldset>
  )
}

export type ExistingReview = { id: number; blastRadius: number; subtlety: number; body: string }

export function ReviewForm({ itemCode, existing }: { itemCode: string; existing: ExistingReview | null }) {
  const [state, formAction] = useActionState(saveReview, undefined)
  const [isDeleting, startDelete] = useTransition()

  return (
    <form action={formAction} className="bg-obsidian-light/30 border border-obsidian-border p-6 tactical-border-sm space-y-5">
      <h4 className="text-sm font-bold text-slate-200 uppercase tracking-widest">{existing ? 'Amend Your Field Report' : 'File a Field Report'}</h4>
      <input type="hidden" name="itemCode" value={itemCode} />

      {state?.error && (
        <div className="p-3 bg-crimson-dim border border-crimson text-crimson font-mono text-xs uppercase tracking-wider" aria-live="polite">[ERROR] {state.error}</div>
      )}
      {state?.success && (
        <div className="p-3 bg-green-500/10 border border-green-500/50 text-green-400 font-mono text-xs uppercase tracking-wider" aria-live="polite">[OK] {state.success}</div>
      )}

      <div className="flex flex-wrap gap-8">
        <RatingPicker name="blastRadius" defaultValue={existing?.blastRadius ?? 0} />
        <RatingPicker name="subtlety" defaultValue={existing?.subtlety ?? 0} />
      </div>

      <div>
        <label htmlFor="review-body" className="block text-[10px] font-bold text-cyan-glow/70 mb-2 uppercase tracking-widest">Report</label>
        <textarea
          id="review-body"
          name="body"
          required
          minLength={3}
          maxLength={500}
          rows={3}
          defaultValue={existing?.body ?? ''}
          placeholder="Describe the deployment. Omit coordinates."
          className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-slate-200 font-mono text-sm focus:border-cyan-glow focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <SubmitButton loadingText="Transmitting..." className="px-6 py-2 border border-cyan-glow text-cyan-glow bg-cyan-glow/10 hover:bg-cyan-glow hover:text-obsidian font-bold uppercase tracking-widest text-xs transition-colors">
          {existing ? 'Update Report' : 'Submit Report'}
        </SubmitButton>
        {existing && (
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => startDelete(() => deleteReview(existing.id))}
            className="px-6 py-2 border border-crimson/50 text-crimson hover:bg-crimson/20 font-bold uppercase tracking-widest text-xs disabled:opacity-50"
          >
            {isDeleting ? 'Shredding...' : 'Shred Report'}
          </button>
        )}
      </div>
    </form>
  )
}

export function AdminDeleteReviewButton({ reviewId }: { reviewId: number }) {
  const [isPending, startTransition] = useTransition()
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => deleteReview(reviewId))}
      className="text-[10px] text-crimson/70 hover:text-crimson uppercase tracking-widest disabled:opacity-50"
    >
      {isPending ? 'Redacting...' : 'Redact'}
    </button>
  )
}
