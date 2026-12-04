'use client'

import { useState } from 'react'
import { useIsClient } from '@/lib/useIsClient'
import { createPortal } from 'react-dom'
import { deleteUser, toggleAdmin, setUserPassword } from '@/app/actions/admin'
import { resetAchievements } from '@/app/actions/achievements'

export function AdminUserActions({ user }: { user: { id: number, username: string, admin: boolean } }) {
  const [confirmAction, setConfirmAction] = useState<'promote' | 'demote' | 'purge' | 'reset' | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const mounted = useIsClient()
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordFormKey, setPasswordFormKey] = useState(0)

  const handleToggleClick = () => {
    setConfirmAction(user.admin ? 'demote' : 'promote')
  }

  const handleDeleteClick = () => {
    setConfirmAction('purge')
  }

  const executeAction = async () => {
    if (!confirmAction) return
    setIsProcessing(true)

    const formData = new FormData()
    formData.append('userId', user.id.toString())

    try {
      if (confirmAction === 'purge') {
        await deleteUser(formData)
        setSuccessMsg('Task successful: Operative purged permanently.')
      } else if (confirmAction === 'reset') {
        await resetAchievements(user.id)
        setSuccessMsg(`Task successful: Commendations for ${user.username} revoked.`)
      } else {
        formData.append('currentAdmin', user.admin.toString())
        await toggleAdmin(formData)
        setSuccessMsg(`Task successful: Operative ${confirmAction}d.`)
      }
    } catch (e) {
      console.error(e)
    }

    setConfirmAction(null)
    setIsProcessing(false)
  }

  const openPasswordModal = () => {
    setPasswordError(null)
    setPasswordFormKey(k => k + 1) // remount the form so old input is cleared
    setPasswordOpen(true)
  }

  const submitPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsProcessing(true)
    setPasswordError(null)

    const formData = new FormData(e.currentTarget)
    formData.append('userId', user.id.toString())

    try {
      const result = await setUserPassword(formData)
      if (result.error) {
        setPasswordError(result.error)
      } else {
        setPasswordOpen(false)
        setSuccessMsg(`Task successful: Passcode for ${user.username} updated.`)
      }
    } catch (e) {
      console.error(e)
      setPasswordError('Failed to update passcode')
    }

    setIsProcessing(false)
  }

  return (
    <>
      <td className="px-6 py-4 text-right flex justify-end gap-3">
        <button
          onClick={handleToggleClick}
          className="text-cyan-glow hover:text-white px-3 py-1 border border-cyan-glow/30 hover:bg-cyan-glow/20 text-[10px] uppercase tracking-widest transition-all"
        >
          {user.admin ? 'Revoke' : 'Elevate'}
        </button>
        <button
          onClick={openPasswordModal}
          className="text-amber-400 hover:text-white px-3 py-1 border border-amber-400/30 hover:bg-amber-400/20 text-[10px] uppercase tracking-widest transition-all"
        >
          Passcode
        </button>
        <button
          onClick={() => setConfirmAction('reset')}
          className="text-violet-400 hover:text-white px-3 py-1 border border-violet-400/30 hover:bg-violet-400/20 text-[10px] uppercase tracking-widest transition-all"
        >
          Reset Medals
        </button>
        <button
          onClick={handleDeleteClick}
          className="text-crimson hover:text-white px-3 py-1 border border-crimson/30 hover:bg-crimson/20 hover:border-crimson text-[10px] uppercase tracking-widest transition-all"
        >
          Purge
        </button>
      </td>

      {/* Confirmation Modal */}
      {mounted && createPortal(
        <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-all duration-300 ${confirmAction ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className={`bg-obsidian border border-cyan-glow/50 p-6 max-w-md w-full tactical-border box-shadow-cyan relative transform transition-all duration-300 ${confirmAction ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}>

            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-glow"></div>
            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-cyan-glow"></div>
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-glow"></div>
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-glow"></div>

            <h3 className={`text-xl font-bold uppercase tracking-widest mb-4 ${confirmAction === 'purge' ? 'text-crimson' : 'text-cyan-glow'}`}>
              {confirmAction === 'purge' ? 'Confirm Purge Directive' : confirmAction === 'reset' ? 'Confirm Commendation Reset' : 'Confirm Clearance Change'}
            </h3>

            <p className="text-slate-300 mb-8 font-mono text-sm leading-relaxed">
              {confirmAction === 'reset' ? (
                <>Revoke every commendation for <span className="font-bold text-white">{user.username}</span>? Their past orders will no longer count, so they start again from zero.</>
              ) : (
                <>Are you sure you want to <span className="font-bold text-white">{confirmAction}</span> operative ID: {user.id}? This action will be logged in the mainframe.</>
              )}
            </p>

            <div className="flex justify-end gap-4">
              <button
                onClick={() => setConfirmAction(null)}
                disabled={isProcessing}
                className="px-4 py-2 border border-slate-600 text-slate-400 hover:text-white hover:border-white hover:bg-slate-800 uppercase tracking-widest text-xs transition-all disabled:opacity-50"
              >
                Abort
              </button>
              <button
                onClick={executeAction}
                disabled={isProcessing}
                className={`px-4 py-2 border uppercase tracking-widest text-xs transition-all flex items-center gap-2 disabled:opacity-50 ${confirmAction === 'purge'
                    ? 'border-crimson text-crimson hover:bg-crimson/20'
                    : 'border-cyan-glow text-cyan-glow hover:bg-cyan-glow/20'
                  }`}
              >
                {isProcessing ? (
                  <>
                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                    Processing...
                  </>
                ) : 'Execute'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Password Modal */}
      {mounted && createPortal(
        <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-all duration-300 ${passwordOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <form
            key={passwordFormKey}
            onSubmit={submitPassword}
            className={`bg-obsidian border border-amber-400/50 p-6 max-w-md w-full tactical-border relative transform transition-all duration-300 text-left ${passwordOpen ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}
          >
            <h3 className="text-xl font-bold uppercase tracking-widest mb-4 text-amber-400">
              Override Passcode
            </h3>
            <p className="text-slate-300 mb-6 font-mono text-sm leading-relaxed">
              Set a new passcode for operative <span className="font-bold text-white">{user.username}</span> (ID: {user.id}).
            </p>

            {passwordError && (
              <div className="mb-4 p-3 bg-crimson-dim border border-crimson text-crimson font-mono text-xs uppercase tracking-wider" aria-live="polite">
                [ERROR] {passwordError}
              </div>
            )}

            <div className="space-y-4 mb-8">
              <div>
                <label htmlFor={`newPassword-${user.id}`} className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">New Passcode</label>
                <input id={`newPassword-${user.id}`} name="newPassword" type="password" required minLength={3} maxLength={50} autoComplete="new-password" className="w-full bg-obsidian border border-obsidian-border px-4 py-2 text-amber-400 font-mono focus:border-amber-400 focus:outline-none" />
              </div>
              <div>
                <label htmlFor={`confirmPassword-${user.id}`} className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">Confirm Passcode</label>
                <input id={`confirmPassword-${user.id}`} name="confirmPassword" type="password" required minLength={3} maxLength={50} autoComplete="new-password" className="w-full bg-obsidian border border-obsidian-border px-4 py-2 text-amber-400 font-mono focus:border-amber-400 focus:outline-none" />
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setPasswordOpen(false)}
                disabled={isProcessing}
                className="px-4 py-2 border border-slate-600 text-slate-400 hover:text-white hover:border-white hover:bg-slate-800 uppercase tracking-widest text-xs transition-all disabled:opacity-50"
              >
                Abort
              </button>
              <button
                type="submit"
                disabled={isProcessing}
                className="px-4 py-2 border border-amber-400 text-amber-400 hover:bg-amber-400/20 uppercase tracking-widest text-xs transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                    Processing...
                  </>
                ) : 'Execute'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Success Modal */}
      {mounted && createPortal(
        <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-all duration-300 ${successMsg ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <div className={`bg-obsidian border border-green-500/50 p-6 max-w-md w-full tactical-border shadow-[0_0_15px_rgba(34,197,94,0.2)] relative transform transition-all duration-300 ${successMsg ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}>
            <h3 className="text-xl font-bold uppercase tracking-widest mb-4 text-green-400 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              Directive Complete
            </h3>
            <p className="text-slate-300 mb-8 font-mono text-sm">
              {successMsg}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setSuccessMsg(null)}
                className="px-6 py-2 border border-green-500/50 text-green-400 hover:bg-green-500/20 uppercase tracking-widest text-xs transition-all"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
