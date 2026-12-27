import type { Metadata } from 'next'
import { AuthShell } from '@/components/forge/auth-shell'
import { SignupForm } from '@/components/forge/signup-form'

export const metadata: Metadata = {
  title: 'Sign up',
  description: 'Create your FORGE lab account with your college roll number.',
}

export default function SignupPage() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  )
}
