import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChangePasswordForm } from '@/components/ChangePasswordForm'
import { syncAchievements } from '@/lib/achievementStore'

export default async function UserCpPage() {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { orders: { orderBy: { createdAt: 'desc' }, include: { items: true } } }
  })

  if (!user) {
    redirect('/login')
  }

  const achievements = await syncAchievements(user.id)
  const unlockedCount = achievements.filter(a => a.unlocked).length

  return (
    <div className="container mx-auto px-4 py-16 max-w-5xl">
      <div className="flex items-center gap-4 mb-12 border-b-2 border-cyan-glow/50 pb-4">
        <div className="w-4 h-4 bg-cyan-glow animate-pulse-fast box-shadow-cyan tactical-border-sm"></div>
        <h1 className="text-3xl font-bold text-cyan-glow tracking-[0.2em] uppercase text-shadow-cyan">
          Operative Dossier: {user.username}
        </h1>
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border p-8 tactical-border mb-12 relative overflow-hidden backdrop-blur-md">
        <div className="absolute right-0 top-0 w-32 h-32 bg-cyan-glow/5 blur-3xl rounded-full"></div>
        <h2 className="text-xl font-bold text-slate-200 mb-6 uppercase tracking-widest border-b border-cyan-glow/20 pb-2">Classification Details</h2>
        <div className="space-y-4 font-mono text-sm">
          <p className="flex items-center gap-4 border-b border-obsidian-border pb-2">
            <span className="text-cyan-glow w-24">SYS_ID:</span> 
            <span className="text-slate-300">{user.id}</span>
          </p>
          <p className="flex items-center gap-4 border-b border-obsidian-border pb-2">
            <span className="text-cyan-glow w-24">CLEARANCE:</span> 
            <span className={`px-2 py-1 text-[10px] uppercase border ${user.admin ? 'bg-crimson/10 text-crimson border-crimson/50' : 'bg-obsidian border-cyan-glow/30 text-cyan-glow'}`}>
              {user.admin ? 'Level_4_Command' : 'Level_1_Standard'}
            </span>
          </p>
        </div>
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border p-8 tactical-border mb-12 backdrop-blur-md">
        <div className="flex items-baseline justify-between mb-6 border-b border-cyan-glow/20 pb-2">
          <h2 className="text-xl font-bold text-slate-200 uppercase tracking-widest">Commendations</h2>
          <span className="font-mono text-xs text-cyan-glow tracking-widest">{unlockedCount} / {achievements.length} UNLOCKED</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map(a => (
            <div
              key={a.id}
              className={`p-4 border tactical-border-sm font-mono ${a.unlocked ? 'border-cyan-glow/60 bg-cyan-glow/10 box-shadow-cyan' : 'border-obsidian-border bg-obsidian/60 opacity-50'}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`w-2 h-2 ${a.unlocked ? 'bg-cyan-glow animate-pulse-fast' : 'bg-obsidian-border'}`}></span>
                <span className={`text-sm font-bold uppercase tracking-wider ${a.unlocked ? 'text-cyan-glow' : 'text-slate-500'}`}>
                  {a.unlocked ? a.name : '[LOCKED]'}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{a.description}</p>
              {a.unlockedAt && (
                <p className="text-[10px] text-cyan-glow/50 mt-2 tracking-widest">UNLOCKED {a.unlockedAt.toLocaleDateString()}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border p-8 tactical-border mb-12 backdrop-blur-md">
        <h2 className="text-xl font-bold text-slate-200 mb-6 uppercase tracking-widest border-b border-cyan-glow/20 pb-2">Security Credentials</h2>
        <ChangePasswordForm />
      </div>

      <div className="bg-obsidian-light/50 border border-obsidian-border p-8 tactical-border backdrop-blur-md">
        <h2 className="text-xl font-bold text-slate-200 mb-6 uppercase tracking-widest border-b border-cyan-glow/20 pb-2">Procurement History</h2>
        
        {user.orders.length === 0 ? (
          <p className="text-cyan-glow/50 font-mono italic">[NO_RECORDS_FOUND]</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-sm">
              <thead className="text-xs uppercase text-cyan-glow border-b border-cyan-glow/30">
                <tr>
                  <th className="px-4 py-3">Tx_ID</th>
                  <th className="px-4 py-3">Assets</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Intel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-border text-slate-300">
                {user.orders.map(order => (
                  <tr key={order.id} className="hover:bg-cyan-glow/5 transition-colors group">
                    <td className="px-4 py-4 text-cyan-glow/50">#{order.id}</td>
                    <td className="px-4 py-4">
                      <ul className="space-y-1">
                        {order.items.map(i => (
                          <li key={i.id} className="flex items-baseline gap-2">
                            <span className="text-cyan-glow/70">{i.quantity}x</span>
                            <span className="font-bold group-hover:text-cyan-glow transition-colors">{i.itemName}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-4">${order.total.toLocaleString()}</td>
                    <td className="px-4 py-4 text-slate-500">{order.createdAt.toLocaleDateString()}</td>
                    <td className="px-4 py-4">
                      <Link href={`/checkout/confirmed?orderId=${order.id}`} className="text-cyan-glow hover:text-white text-xs uppercase tracking-widest hover:text-shadow-cyan transition-colors">
                        [ACCESS_LOG]
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
