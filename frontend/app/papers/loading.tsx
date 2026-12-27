import { AppShell } from '@/components/forge/app-shell'
import { PapersListSkeleton } from '@/components/forge/papers-skeleton'

export default function PapersLoading() {
  return (
    <AppShell active="papers">
      <PapersListSkeleton />
    </AppShell>
  )
}
