import { ArrowLeft, Lightbulb } from 'lucide-react'
import type { Mission as MissionT, WorldNode } from '@/types'
import { useMission } from '@/app/useMission'
import { formatSkill } from '@/lib/format'
import { Answering } from '@/components/Answering'
import { Feedback } from '@/components/Feedback'
import { DontUnderstand } from '@/components/DontUnderstand'
import { ErrorPanel } from '@/components/ErrorPanel'
import { ProgressStrip } from '@/components/ProgressStrip'
import { QuestionSkeleton } from '@/components/QuestionSkeleton'
import { MissionSummary } from '@/screens/MissionSummary'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { World } from '@/app/useWorld'

/** One mission, start to summary. All state lives in useMission; this renders it. */
export function Mission({
  node,
  world,
  type,
  focusSkill,
  onExit,
}: {
  node: WorldNode
  world: World
  type: MissionT['type']
  focusSkill?: string
  onExit: () => void
}) {
  const { mission, phase, error, idx, item, evidences, last, before, submit, next } = useMission(
    node,
    world,
    type,
    focusSkill,
  )

  if (phase === 'loading') {
    return (
      <main className="mx-auto max-w-xl px-6 py-12">
        <QuestionSkeleton message="Writing a mission for you…" />
      </main>
    )
  }

  if (phase === 'error') {
    return (
      <main className="mx-auto max-w-xl px-6 py-12">
        <ErrorPanel
          title="That didn't work"
          message={error}
          actionLabel="Back to the map"
          onAction={onExit}
        />
      </main>
    )
  }

  if (phase === 'done' && mission) {
    return (
      <MissionSummary
        node={node}
        world={world}
        before={before.current}
        evidences={evidences}
        onExit={onExit}
      />
    )
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <Button
        variant="ghost"
        size="sm"
        onClick={onExit}
        className="text-muted-foreground -ml-2 text-xs"
      >
        <ArrowLeft className="size-3.5" /> {node.title}
      </Button>

      <ProgressStrip
        total={mission?.items.length ?? 0}
        current={idx}
        label="Mission progress"
        className="mt-5"
      />

      {focusSkill && (
        <Alert className="mt-6 border-amber-500/30 bg-amber-500/5">
          <Lightbulb className="size-4 text-amber-400" />
          <AlertDescription>
            Backtracking to <strong>{formatSkill(focusSkill)}</strong> — that's what's actually
            blocking you here.
          </AlertDescription>
        </Alert>
      )}

      {mission?.scenario && (
        <Card className="bg-card/50 mt-6">
          <CardContent className="text-foreground/85 text-sm">{mission.scenario}</CardContent>
        </Card>
      )}

      {item && (
        <>
          <p className="mt-8 text-lg leading-relaxed">{item.question}</p>
          {last ? (
            <Feedback
              evidence={last}
              onNext={next}
              nextLabel={idx + 1 >= (mission?.items.length ?? 0) ? 'Finish' : 'Next'}
            />
          ) : (
            <Answering
              key={item.question}
              item={item}
              disabled={phase === 'grading'}
              voice={mission?.type === 'roleplay'}
              onSubmit={submit}
            />
          )}
        </>
      )}

      {!last && <DontUnderstand concept={`${node.title}: ${item?.question ?? node.blurb}`} />}
    </main>
  )
}
