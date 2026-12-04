'use client'

import { useActionState, useEffect, useRef } from 'react'
import { changePassword } from '@/app/actions/auth'
import { SubmitButton } from '@/components/SubmitButton'

const inputClass =
  'w-full bg-obsidian border border-obsidian-border rounded-none px-4 py-3 text-cyan-glow font-mono focus:border-cyan-glow focus:outline-none focus:ring-1 focus:ring-cyan-glow transition-colors'
const labelClass = 'block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest'

export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePassword, undefined)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state?.success) formRef.current?.reset()
  }, [state])

  return (
    <form ref={formRef} action={formAction} className="space-y-6 max-w-md">
      {state?.error && (
        <div className="p-4 bg-crimson-dim border border-crimson text-crimson font-mono text-sm uppercase tracking-wider" aria-live="polite">
          [ERROR] {state.error}
        </div>
      )}
      {state?.success && (
        <div className="p-4 bg-green-500/10 border border-green-500/50 text-green-400 font-mono text-sm uppercase tracking-wider" aria-live="polite">
          [OK] {state.success}
        </div>
      )}

      <div>
        <label htmlFor="currentPassword" className={labelClass}>Current Passcode</label>
        <input id="currentPassword" name="currentPassword" type="password" required autoComplete="current-password" className={inputClass} />
      </div>
      <div>
        <label htmlFor="newPassword" className={labelClass}>New Passcode</label>
        <input id="newPassword" name="newPassword" type="password" required minLength={3} maxLength={50} autoComplete="new-password" className={inputClass} />
      </div>
      <div>
        <label htmlFor="confirmPassword" className={labelClass}>Confirm New Passcode</label>
        <input id="confirmPassword" name="confirmPassword" type="password" required minLength={3} maxLength={50} autoComplete="new-password" className={inputClass} />
      </div>

      <SubmitButton loadingText="Rekeying..." className="px-6 py-3 tactical-border-sm bg-cyan-glow/10 border border-cyan-glow text-cyan-glow font-bold uppercase tracking-[0.2em] text-sm hover:bg-cyan-glow hover:text-obsidian transition-all duration-300">
        Update Passcode
      </SubmitButton>
    </form>
  )
}
