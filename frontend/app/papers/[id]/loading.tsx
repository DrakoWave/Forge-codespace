import { AppShell } from '@/components/forge/app-shell'
import { PaperDetailSkeleton } from '@/components/forge/papers-skeleton'

export default function PaperLoading() {
  return (
    <AppShell active="papers">
      <PaperDetailSkeleton />
    </AppShell>
  )
}
