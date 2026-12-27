import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/forge/app-shell'
import { CodingWorkspace } from '@/components/forge/workspace/coding-workspace'
import { getPaper, questionId } from '@/lib/papers'
import { getQuestion } from '@/lib/workspace'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; qid: string }>
}): Promise<Metadata> {
  const { id, qid } = await params
  const paper = getPaper(id)
  const question = await getQuestion(id, qid)
  if (!paper || !question) return { title: 'Question not found' }

  return {
    title: `${question.title} — ${paper.title}`,
    description: `Solve ${question.title} (${question.marks} marks) in the ${paper.title} lab paper.`,
  }
}

export default async function QuestionWorkspacePage({
  params,
}: {
  params: Promise<{ id: string; qid: string }>
}) {
  const { id, qid } = await params
  const paper = getPaper(id)
  const question = await getQuestion(id, qid)
  if (!paper || !question) notFound()

  const prevIndex = question.number - 2
  const nextIndex = question.number
  const prev =
    prevIndex >= 0 ? { id: questionId(prevIndex), title: paper.questions[prevIndex].title } : null
  const next =
    nextIndex < paper.questions.length
      ? { id: questionId(nextIndex), title: paper.questions[nextIndex].title }
      : null

  return (
    <AppShell active="papers" exam={paper.exam ? { paperId: paper.id, durationMinutes: 90 } : null}>
      <CodingWorkspace
        key={`${paper.id}:${question.id}`}
        paper={paper}
        question={question}
        prev={prev}
        next={next}
      />
    </AppShell>
  )
}
