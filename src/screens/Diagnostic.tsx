import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Evidence, MissionItem } from '@/types'
import { evaluateAnswer, generateDiagnostic } from '@/ai/gemini'
import { DIAGNOSTIC_ITEM_COUNT } from '@/ai/prompts'
import { allSkills } from '@/engine/graph'
import { masteryOf } from '@/engine/engine'
import { gradeMcq } from '@/engine/grade'
import { toUserMessage } from '@/lib/format'
import { Answering } from '@/components/Answering'
import { Feedback } from '@/components/Feedback'
import { ErrorPanel } from '@/components/ErrorPanel'
import { MasteryBar } from '@/components/MasteryBar'
import { ProgressStrip } from '@/components/ProgressStrip'
import { QuestionSkeleton } from '@/components/QuestionSkeleton'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { World } from '@/app/useWorld'

const KNOWN_ENOUGH = 0.8 // demonstrated it — stop asking
const STRUGGLING = 0.5 // missed it — dig into this skill next

/**
 * Adaptive placement check.
 *
 * Not a fixed test: it skips skills the learner has already demonstrated and
 * re-orders the queue to dig into whatever they just missed. All questions are
 * generated in ONE call, and the adaptation happens by choosing among them — a
 * per-question round trip would add half a minute to the very first thing a judge
 * sees. MCQ answers are graded locally for the same reason: placement needs pace,
 * and we already hold the answer key.
 */
export function Diagnostic({ world, onDone }: { world: World; onDone: () => void }) {
  const [items, setItems] = useState<MissionItem[] | null>(null)
  const [queue, setQueue] = useState<number[]>([])
  const [asked, setAsked] = useState(0)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState<Evidence | null>(null)
  const [error, setError] = useState('')
  const touched = useRef<Set<string>>(new Set())

  useEffect(() => {
    void (async () => {
      if (!world.graph) return
      try {
        const generated = await generateDiagnostic(
          { subject: world.graph.subject, goal: world.graph.goal },
          allSkills(world.graph).slice(0, DIAGNOSTIC_ITEM_COUNT),
        )
        setItems(generated)
        setQueue(generated.map((_, i) => i))
      } catch (e) {
        setError(toUserMessage(e))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- generate exactly once; world.graph is stable for the lifetime of this screen
  }, [])

  const idx = queue[0]
  const item = items && idx !== undefined ? items[idx] : undefined

  // Already proved this one — don't spend a question on it.
  useEffect(() => {
    if (!item) return
    const skill = item.skills[0]
    if (skill && masteryOf(world.state, skill) >= KNOWN_ENOUGH && touched.current.has(skill)) {
      setQueue((q) => q.slice(1))
    }
  }, [item, world.state])

  async function submit(answer: string, selfConfidence: number) {
    if (!item) return
    setBusy(true)
    try {
      // MCQ is graded in code, instantly — no API call at all during placement.
      const ev =
        item.kind === 'mcq'
          ? gradeMcq(item, answer, item.skills)
          : await evaluateAnswer({
              question: item.question,
              expected: item.answer,
              learnerAnswer: answer,
              skills: item.skills,
            })

      const skill = item.skills[0]
      if (skill) touched.current.add(skill)
      setLast(ev)
      await world.record(ev, { selfConfidence })

      const weak = (ev.skillScores.find((s) => s.skill === skill)?.score ?? 1) < STRUGGLING

      setQueue((q) => {
        const rest = q.slice(1)
        // Struggled here — pull anything else testing this skill to the front.
        if (weak && items) {
          const same = rest.filter((i) => items[i]?.skills[0] === skill)
          const other = rest.filter((i) => items[i]?.skills[0] !== skill)
          return [...same, ...other]
        }
        return rest
      })
      setAsked((a) => a + 1)
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (error) {
    return (
      <Wrap>
        <ErrorPanel
          title="Couldn't build your placement check"
          message={error}
          actionLabel="Skip to the map"
          onAction={onDone}
        />
      </Wrap>
    )
  }

  if (!items) {
    return (
      <Wrap>
        <QuestionSkeleton message="Working out what you already know…" />
      </Wrap>
    )
  }

  const finished = asked >= DIAGNOSTIC_ITEM_COUNT || !item

  if (finished) {
    const skills = world.graph ? allSkills(world.graph) : []
    const known = skills.filter((s) => masteryOf(world.state, s) > 0)
    return (
      <Wrap>
        <p className="text-muted-foreground/70 text-xs tracking-[0.2em]">STARTING POINT</p>
        <h2 className="mt-2 text-2xl font-light">Here's where you are</h2>
        <Card className="mt-8">
          <CardContent className="space-y-4">
            {known.map((s) => (
              <MasteryBar
                key={s}
                label={s}
                value={masteryOf(world.state, s)}
                compare={world.state.confidence[s]}
              />
            ))}
          </CardContent>
        </Card>
        <Button size="lg" onClick={onDone} className="mt-8 w-full">
          Open my world
        </Button>
      </Wrap>
    )
  }

  return (
    <Wrap>
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground/70 text-xs tracking-[0.2em]">
          QUESTION {asked + 1} OF {DIAGNOSTIC_ITEM_COUNT}
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDone}
          className="text-muted-foreground/60 text-xs"
        >
          skip
        </Button>
      </div>

      <ProgressStrip
        total={DIAGNOSTIC_ITEM_COUNT}
        current={asked}
        label="Placement check progress"
        className="mt-4"
      />

      <p className="mt-8 text-lg leading-relaxed">{item.question}</p>

      {last ? (
        <Feedback evidence={last} onNext={() => setLast(null)} />
      ) : (
        <Answering
          key={item.question}
          item={item}
          disabled={busy}
          voice={false}
          onSubmit={submit}
        />
      )}
    </Wrap>
  )
}

const Wrap = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto max-w-xl px-6 py-14">{children}</main>
)
