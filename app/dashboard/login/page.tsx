import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isDashboardReady, isOwner } from '@/lib/dashboard/auth'
import { MIN_PASSWORD } from '@/lib/dashboard/session'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Sign in' }
export const instant = false

export default async function LoginPage() {
  if (await isOwner()) redirect('/dashboard')
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-16">
      <h1 className="text-h1">Your dashboard</h1>
      {isDashboardReady() ? (
        <>
          <p className="mt-4 text-ink-2">Sign in to change the website, look after photos and see who’s coming.</p>
          <LoginForm />
        </>
      ) : (
        <div className="mt-6 space-y-4 text-ink-2">
          <p>One step is left before you can sign in: choosing your password.</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Open your project on vercel.com, then Settings, then Environment Variables.</li>
            <li>Add one named <strong className="font-medium text-ink">DASHBOARD_PASSWORD</strong>. Its value is the password you want, at least {MIN_PASSWORD} characters.</li>
            <li>Open Deployments and redeploy the latest one.</li>
          </ol>
        </div>
      )}
    </main>
  )
}
