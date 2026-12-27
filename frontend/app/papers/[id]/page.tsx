import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/forge/app-shell'
import { PaperDetail } from '@/components/forge/paper-detail'
import { PAPERS, getPaper, languageLabel } from '@/lib/papers'

export function generateStaticParams() {
  return PAPERS.map((paper) => ({ id: paper.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const paper = getPaper(id)
  if (!paper) return { title: 'Paper not found' }

  return {
    title: paper.title,
    description: `${paper.title} — ${paper.questions.length} questions in ${languageLabel(paper.language)}.`,
  }
}

export default async function PaperPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const paper = getPaper(id)
  if (!paper) notFound()

  return (
    <AppShell active="papers">
      <PaperDetail paper={paper} />
    </AppShell>
  )
}
