import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { AdminDeleteReviewButton, ReviewForm } from './ReviewForm'

function Pips({ value, label }: { value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-2" title={`${label}: ${value.toFixed(1)} / 5`}>
      <span className="text-[10px] text-slate-500 uppercase tracking-widest">{label}</span>
      <span className="font-mono text-sm tracking-tight" aria-hidden="true">
        {[1, 2, 3, 4, 5].map(n => (
          <span key={n} className={n <= Math.round(value) ? 'text-crimson' : 'text-slate-700'}>☢</span>
        ))}
      </span>
      <span className="sr-only">{value.toFixed(1)} of 5</span>
    </span>
  )
}

export async function ProductReviews({ itemId, itemCode }: { itemId: number; itemCode: string }) {
  const [session, reviews] = await Promise.all([
    getSession(),
    prisma.review.findMany({
      where: { itemId },
      orderBy: { updatedAt: 'desc' },
      include: { user: { select: { username: true } } },
    }),
  ])

  // "Verified Purchase" means the reviewer has ordered this item at least once.
  const buyers = reviews.length
    ? await prisma.order.findMany({
        where: { userId: { in: reviews.map(r => r.userId) }, items: { some: { itemCode } } },
        select: { userId: true },
        distinct: ['userId'],
      })
    : []
  const verified = new Set(buyers.map(b => b.userId))

  const avg = (key: 'blastRadius' | 'subtlety') => reviews.reduce((sum, r) => sum + r[key], 0) / (reviews.length || 1)
  const mine = session ? reviews.find(r => r.userId === session.userId) ?? null : null

  return (
    <section className="pt-16 border-t border-obsidian-border relative z-10 mb-16">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 bg-crimson animate-pulse-fast"></span>
          <h3 className="text-2xl font-bold text-slate-200 uppercase tracking-[0.2em]">Field Reports</h3>
          <span className="text-xs text-slate-500 font-mono">({reviews.length})</span>
        </div>
        {reviews.length > 0 && (
          <div className="flex flex-wrap gap-6">
            <Pips value={avg('blastRadius')} label="Blast Radius" />
            <Pips value={avg('subtlety')} label="Subtlety" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <p className="text-cyan-glow/50 italic font-mono text-sm">[NO_SURVIVORS_HAVE_REPORTED]</p>
          ) : (
            reviews.map(r => (
              <article key={r.id} className="bg-obsidian-light/50 border border-obsidian-border p-5 tactical-border-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-cyan-glow uppercase tracking-wider text-sm">{r.user.username}</span>
                    {verified.has(r.userId) && (
                      <span className="px-2 py-0.5 text-[10px] uppercase tracking-widest border border-green-500/50 text-green-400 bg-green-500/10">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <time className="text-[10px] text-slate-500 font-mono" dateTime={r.updatedAt.toISOString()}>
                      {r.updatedAt.toLocaleDateString()}
                    </time>
                    {session?.admin && r.userId !== session.userId && <AdminDeleteReviewButton reviewId={r.id} />}
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 mb-3">
                  <Pips value={r.blastRadius} label="Blast Radius" />
                  <Pips value={r.subtlety} label="Subtlety" />
                </div>
                <p className="text-slate-300 font-mono text-sm leading-relaxed whitespace-pre-line break-words">{r.body}</p>
              </article>
            ))
          )}
        </div>

        <div>
          {session ? (
            <ReviewForm
              key={mine ? `${mine.id}-${mine.updatedAt.getTime()}` : 'new'}
              itemCode={itemCode}
              existing={mine && { id: mine.id, blastRadius: mine.blastRadius, subtlety: mine.subtlety, body: mine.body }}
            />
          ) : (
            <div className="border border-obsidian-border p-6 font-mono text-sm text-slate-400">
              <Link href="/login" className="text-cyan-glow hover:underline">Authenticate</Link> to file a field report.
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
