import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Lightbulb, Loader2, TriangleAlert } from 'lucide-react'
import type { Evidence, Mission as MissionT, WorldNode } from '@/types'
import { bestStrategy, masteryOf } from '@/engine/engine'
import { gradeMcq } from '@/engine/grade'
import { evaluateAnswer, generateMission } from '@/ai/gemini'
import { formatSkill } from '@/lib/format'
import { Answering } from '@/components/Answering'
import { Feedback } from '@/components/Feedback'
import { DontUnderstand } from '@/components/DontUnderstand'
import { MissionSummary } from './MissionSummary'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { World } from '@/app/useWorld'

type Phase = 'loading' | 'playing' | 'grading' | 'done' | 'error'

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
  const [mission, setMission] = useState<MissionT | null>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const [error, setError] = useState('')
  const [idx, setIdx] = useState(0)
  const [evidences, setEvidences] = useState<Evidence[]>([])
  const [last, setLast] = useState<Evidence | null>(null)

  // Snapshot mastery when the mission opens so the summary can show the delta.
  const before = useRef<Record<string, number>>({})
  const strategy = useRef(bestStrategy(world.state, 'simple explanation'))

  useEffect(() => {
    before.current = Object.fromEntries(node.skills.map((s) => [s, masteryOf(world.state, s)]))
    void (async () => {
      try {
        const target = focusSkill ? { ...node, skills: [focusSkill] } : node
        setMission(
          await generateMission(target, world.state, strategy.current, type, {
            subject: world.graph?.subject ?? '',
            goal: world.graph?.goal ?? '',
          }),
        )
        setPhase('playing')
      } catch (e) {
        setError(String(e))
        setPhase('error')
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id, type, focusSkill])

  const item = mission?.items[idx]

  async function submit(
    answer: string,
    selfConfidence: number,
    audio?: { mimeType: string; data: string },
  ) {
    if (!item || !mission) return
    const skills = item.skills.length ? item.skills : node.skills
    const opts = { nodeId: node.id, strategy: strategy.current, selfConfidence }

    // MCQ: we hold the answer key, so grade instantly in code — no round trip, and
    // the verdict can never disagree with the option on screen. The model is still
    // asked for its read in the background, purely to enrich the feedback text with
    // misconception detection; mastery is already settled by then.
    if (item.kind === 'mcq' && !audio) {
      const local = gradeMcq(item, answer, skills)
      setLast(local)
      setEvidences((prev) => [...prev, local])
      void world.record(local, opts)
      void evaluateAnswer({
        question: item.question,
        expected: item.answer,
        learnerAnswer: answer,
        skills,
      })
        .then((remote) => {
          // Only patch if this item's verdict is still on screen.
          setLast((prev) =>
            prev === local
              ? { ...local, feedback: remote.feedback, misconception: remote.misconception }
              : prev,
          )
        })
        .catch(() => {}) // enrichment is optional; the local verdict already stands
      return
    }

    setPhase('grading')
    try {
      const ev = await evaluateAnswer({
        question: item.question,
        expected: item.answer,
        learnerAnswer: answer,
        skills,
        audio,
      })
      setLast(ev)
      setEvidences((prev) => [...prev, ev])
      await world.record(ev, opts)
      setPhase('playing')
    } catch (e) {
      setError(String(e))
      setPhase('error')
    }
  }

  function next() {
    setLast(null)
    if (mission && idx + 1 < mission.items.length) setIdx(idx + 1)
    else setPhase('done')
  }

  if (phase === 'loading') {
    return (
      <main className="mx-auto max-w-xl space-y-6 px-6 py-12">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-1 w-full" />
        <div className="space-y-3 pt-6">
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-6 w-2/3" />
        </div>
        <div className="space-y-2 pt-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <p className="text-muted-foreground flex items-center gap-2 pt-2 text-xs" role="status">
          <Loader2 className="size-3 animate-spin" /> Writing a mission for you…
        </p>
      </main>
    )
  }

  if (phase === 'error') {
    return (
      <main className="mx-auto max-w-xl px-6 py-12">
        <Alert variant="destructive">
          <TriangleAlert className="size-4" />
          <AlertTitle>That didn't work</AlertTitle>
          <AlertDescription className="break-words">{error}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={onExit} className="mt-6 w-full">
          Back to the map
        </Button>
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

      <div
        className="mt-5 flex items-center gap-1.5"
        role="progressbar"
        aria-label="Mission progress"
        aria-valuemin={0}
        aria-valuemax={mission?.items.length ?? 0}
        aria-valuenow={idx}
      >
        {mission?.items.map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-0.5 flex-1 rounded-full transition-colors',
              i < idx ? 'bg-brand' : i === idx ? 'bg-muted-foreground' : 'bg-secondary',
            )}
          />
        ))}
      </div>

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
