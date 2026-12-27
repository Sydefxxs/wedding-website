'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/dashboard/ui'
import { login } from '../actions'

export function LoginForm() {
  const [error, action, busy] = useActionState(login, null)
  const [show, setShow] = useState(false)
  return (
    <form action={action} className="mt-8 space-y-6">
      <div>
        <label htmlFor="password" className="mb-2 block font-medium">Password</label>
        <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required autoFocus aria-describedby={error ? 'login-error' : undefined} aria-invalid={Boolean(error)} className={inputClass} />
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-3 text-ink-2">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-5 accent-primary" /> Show password
        </label>
      </div>
      {error && <p id="login-error" role="alert" className="text-error">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
    </form>
  )
}
