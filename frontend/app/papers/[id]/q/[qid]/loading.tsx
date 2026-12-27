import { AppShell } from '@/components/forge/app-shell'
import { WorkspaceSkeleton } from '@/components/forge/workspace/workspace-skeleton'

export default function QuestionLoading() {
  return (
    <AppShell active="papers">
      <WorkspaceSkeleton />
    </AppShell>
  )
}
