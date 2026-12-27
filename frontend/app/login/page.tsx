import type { Metadata } from 'next'
import { AuthShell } from '@/components/forge/auth-shell'
import { LoginForm } from '@/components/forge/login-form'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to FORGE with your name and lab password.',
}

export default function LoginPage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  )
}
