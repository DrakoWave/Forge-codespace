import type { Metadata } from 'next'
import { AppShell } from '@/components/forge/app-shell'
import { PapersWorkspace } from '@/components/forge/papers-workspace'
import { PAPERS, isLanguageId } from '@/lib/papers'

export const metadata: Metadata = {
  title: 'Papers',
  description:
    'Browse lab papers by language, track solved questions and open a paper to see its question list.',
}

export default async function PapersPage({
  searchParams,
}: {
  searchParams: Promise<{ language?: string | string[] }>
}) {
  const params = await searchParams
  const raw = Array.isArray(params.language) ? params.language[0] : params.language
  const initialLanguage = isLanguageId(raw) ? raw : null

  return (
    <AppShell active="papers">
      <PapersWorkspace papers={PAPERS} initialLanguage={initialLanguage} />
    </AppShell>
  )
}
