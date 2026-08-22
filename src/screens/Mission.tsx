import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, CircleCheck, Lightbulb, Loader2, TriangleAlert } from 'lucide-react'
import type { Evidence, Mission as MissionT, MissionItem, WorldNode } from '@/types'
import { STRATEGIES } from '@/types'
import { bestStrategy, findRootCause, masteryOf, shouldProbe } from '@/engine/engine'
import { evaluateAnswer, explain, generateMission } from '@/ai/gemini'
import { MasteryBar } from '@/components/MasteryBar'
import { VoiceAnswer } from '@/components/VoiceAnswer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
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
    setPhase('grading')
    try {
      let ev = await evaluateAnswer({
        question: item.question,
        expected: item.answer,
        learnerAnswer: answer,
        skills: item.skills.length ? item.skills : node.skills,
        audio,
      })

      // For multiple choice we already know the right answer, so correctness is
      // decided here rather than by the model. Keeps the mastery bar from ever
      // disagreeing with the option the learner can see they picked.
      if (item.kind === 'mcq') {
        const right = answer.trim() === item.answer.trim()
        ev = {
          ...ev,
          correct: right,
          skillScores: ev.skillScores.map((s) => ({
            skill: s.skill,
            score: right ? Math.max(s.score, 0.85) : Math.min(s.score, 0.25),
          })),
        }
      }

      setLast(ev)
      setEvidences((prev) => [...prev, ev])
      await world.record(ev, { nodeId: node.id, strategy: strategy.current, selfConfidence })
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
      <div className="mx-auto max-w-xl space-y-6 px-6 py-12">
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
        <p className="text-muted-foreground flex items-center gap-2 pt-2 text-xs">
          <Loader2 className="size-3 animate-spin" /> Writing a mission for you…
        </p>
      </div>
    )
  }

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-xl px-6 py-12">
        <Alert variant="destructive">
          <TriangleAlert className="size-4" />
          <AlertTitle>That didn't work</AlertTitle>
          <AlertDescription className="break-words">{error}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={onExit} className="mt-6 w-full">
          Back to the map
        </Button>
      </div>
    )
  }

  if (phase === 'done' && mission) {
    return (
      <Summary
        node={node}
        world={world}
        before={before.current}
        evidences={evidences}
        onExit={onExit}
      />
    )
  }

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <Button
        variant="ghost"
        size="sm"
        onClick={onExit}
        className="text-muted-foreground -ml-2 text-xs"
      >
        <ArrowLeft className="size-3.5" /> {node.title}
      </Button>

      <div className="mt-5 flex items-center gap-1.5">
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
            Backtracking to <strong>{focusSkill.replace(/_/g, ' ')}</strong> — that's what's
            actually blocking you here.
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
              isLast={idx + 1 >= (mission?.items.length ?? 0)}
            />
          ) : (
            <Answering
              item={item}
              disabled={phase === 'grading'}
              voice={mission?.type === 'roleplay'}
              onSubmit={submit}
            />
          )}
        </>
      )}

      {!last && <DontUnderstand concept={`${node.title}: ${item?.question ?? node.blurb}`} />}
    </div>
  )
}

// ---------------------------------------------------------------- answering

/**
 * Asking the learner is the only honest source of confidence. The model cannot read
 * certainty off typed text, and a self-report is one tap.
 */
const SURE = [
  { label: 'Guessing', v: 0.15 },
  { label: 'Fairly sure', v: 0.55 },
  { label: 'Certain', v: 0.95 },
]

export function Answering({
  item,
  disabled,
  voice,
  onSubmit,
}: {
  item: MissionItem
  disabled: boolean
  voice: boolean
  onSubmit: (
    answer: string,
    selfConfidence: number,
    audio?: { mimeType: string; data: string },
  ) => void
}) {
  const [text, setText] = useState('')
  const [built, setBuilt] = useState<string[]>([])
  const [sure, setSure] = useState(0.55)

  useEffect(() => {
    setText('')
    setBuilt([])
    setSure(0.55)
  }, [item.question])

  const confidence = (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground/70 text-xs">How sure are you?</span>
      {SURE.map((s) => (
        <Badge
          key={s.label}
          variant={sure === s.v ? 'default' : 'outline'}
          onClick={() => setSure(s.v)}
          className="cursor-pointer font-normal"
        >
          {s.label}
        </Badge>
      ))}
    </div>
  )

  // Roleplay is spoken regardless of what kind the model produced.
  if (voice) {
    return (
      <>
        {confidence}
        <VoiceAnswer
          disabled={disabled}
          onSpeak={(audio) => onSubmit('', sure, { mimeType: audio.mimeType, data: audio.data })}
          onType={(t) => onSubmit(t, sure)}
        />
      </>
    )
  }

  if (item.kind === 'mcq' && item.choices) {
    return (
      <>
        {confidence}
        <div className="mt-4 space-y-2">
          {item.choices.map((c, i) => (
            <Button
              key={i}
              variant="outline"
              disabled={disabled}
              onClick={() => onSubmit(c, sure)}
              className="h-auto w-full justify-start px-4 py-3 text-left text-sm font-normal whitespace-normal"
            >
              {c}
            </Button>
          ))}
        </div>
      </>
    )
  }

  if (item.kind === 'build' && item.tiles) {
    const remaining = [...item.tiles]
    for (const b of built) {
      const i = remaining.indexOf(b)
      if (i >= 0) remaining.splice(i, 1)
    }

    // Decoy tiles are what make this hard. Saying so is fair warning — a learner who
    // assumes every piece must be used is confused, not challenged.
    const answer = item.answer.toLowerCase()
    const hasDecoys = item.tiles.some((t) => t && !answer.includes(t.toLowerCase()))

    return (
      <div className="mt-6">
        <div className="border-input min-h-14 rounded-lg border border-dashed p-2">
          <div className="flex flex-wrap gap-1.5">
            {built.map((b, i) => (
              <Button
                key={i}
                size="sm"
                variant="secondary"
                onClick={() => setBuilt(built.filter((_, j) => j !== i))}
              >
                {b}
              </Button>
            ))}
            {!built.length && (
              <span className="text-muted-foreground/60 p-1 text-sm">
                Tap the pieces in order
              </span>
            )}
          </div>
        </div>

        {hasDecoys && (
          <p className="text-muted-foreground/70 mt-2 text-xs">
            Careful — not every piece belongs.
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {remaining.map((t, i) => (
            <Button key={i} size="sm" variant="outline" onClick={() => setBuilt([...built, t])}>
              {t}
            </Button>
          ))}
        </div>

        {confidence}
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={disabled || !built.length}
          onClick={() => onSubmit(built.join(' '), sure)}
        >
          {disabled ? <Loader2 className="size-4 animate-spin" /> : 'Submit'}
        </Button>
      </div>
    )
  }

  return (
    <div>
      <Input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && text.trim() && !disabled && onSubmit(text.trim(), sure)}
        placeholder="Your answer"
        className="mt-6 h-12"
      />
      {confidence}
      <Button
        size="lg"
        className="mt-4 w-full"
        disabled={disabled || !text.trim()}
        onClick={() => onSubmit(text.trim(), sure)}
      >
        {disabled ? <Loader2 className="size-4 animate-spin" /> : 'Submit'}
      </Button>
    </div>
  )
}

function Feedback({
  evidence,
  onNext,
  isLast,
}: {
  evidence: Evidence
  onNext: () => void
  isLast: boolean
}) {
  return (
    <div className="mt-6">
      <Alert
        className={
          evidence.correct
            ? 'border-brand/30 bg-brand/5'
            : 'border-amber-500/30 bg-amber-500/5'
        }
      >
        {evidence.correct ? (
          <CircleCheck className="text-brand size-4" />
        ) : (
          <TriangleAlert className="size-4 text-amber-400" />
        )}
        <AlertDescription className="text-foreground/85">
          {evidence.feedback}
          {evidence.misconception && (
            <span className="text-muted-foreground mt-2 block text-xs">
              Pattern spotted:{' '}
              <span className="text-foreground/70">{evidence.misconception}</span>
            </span>
          )}
        </AlertDescription>
      </Alert>
      <Button size="lg" onClick={onNext} className="mt-4 w-full">
        {isLast ? 'Finish' : 'Next'}
      </Button>
    </div>
  )
}

// ---------------------------------------------------------------- re-teaching

/** Each press switches strategy rather than repeating the last explanation. */
function DontUnderstand({ concept }: { concept: string }) {
  const [tried, setTried] = useState<string[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)

  async function again() {
    setLoading(true)
    const strategy = STRATEGIES[tried.length % STRATEGIES.length]
    try {
      const e = await explain(concept, strategy, tried)
      setText(e.text)
      setTried([...tried, e.strategy || strategy])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="border-border/60 mt-10 border-t pt-4">
      <Button
        variant="link"
        size="sm"
        onClick={again}
        disabled={loading}
        className="text-muted-foreground -ml-2"
      >
        {loading ? (
          <>
            <Loader2 className="size-3.5 animate-spin" /> Trying another way…
          </>
        ) : tried.length ? (
          'Still lost — explain differently'
        ) : (
          "I don't understand"
        )}
      </Button>

      {text && (
        <Card className="bg-card/50 mt-2">
          <CardContent className="space-y-2">
            <p className="text-muted-foreground/70 text-xs tracking-wider">
              {tried[tried.length - 1]?.toUpperCase()}
            </p>
            <p className="text-foreground/85 text-sm leading-relaxed">{text}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- summary

function Summary({
  node,
  world,
  before,
  evidences,
  onExit,
}: {
  node: WorldNode
  world: World
  before: Record<string, number>
  evidences: Evidence[]
  onExit: () => void
}) {
  const right = evidences.filter((e) => e.correct).length
  const probe = shouldProbe(node.id, world.state)
  const cause = probe && world.graph ? findRootCause(node.id, world.graph, world.state) : null

  return (
    <div className="mx-auto max-w-md px-6 py-14">
      <p className="text-muted-foreground/70 text-xs tracking-[0.2em]">MISSION COMPLETE</p>
      <h2 className="mt-2 text-2xl font-light">
        {right}/{evidences.length} landed
      </h2>

      <Card className="mt-8">
        <CardContent className="space-y-4">
          {Object.keys(before).map((s) => (
            <div key={s}>
              <MasteryBar label={s} value={masteryOf(world.state, s)} />
              <p className="text-muted-foreground/70 mt-1 text-[11px]">
                was {Math.round((before[s] ?? 0) * 100)}%
                {masteryOf(world.state, s) > (before[s] ?? 0) && (
                  <span className="text-brand ml-1">
                    +{Math.round((masteryOf(world.state, s) - (before[s] ?? 0)) * 100)}
                  </span>
                )}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {cause && (
        <Alert className="mt-6 border-amber-500/30 bg-amber-500/5">
          <Lightbulb className="size-4 text-amber-400" />
          <AlertTitle className="text-amber-400">Root cause found</AlertTitle>
          <AlertDescription>
            Your problem with {node.title} isn't {node.title}. It's{' '}
            <strong>{cause.skill.replace(/_/g, ' ')}</strong>, from {cause.node.title} — sitting
            at {Math.round(cause.mastery * 100)}%.
          </AlertDescription>
        </Alert>
      )}

      <Button size="lg" onClick={onExit} className="mt-8 w-full">
        Back to the map
      </Button>
    </div>
  )
}
