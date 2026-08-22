import { useEffect, useRef, useState } from 'react'
import type { Evidence, Mission, WorldNode } from '@/types'
import { bestStrategy, masteryOf } from '@/engine/engine'
import { gradeMcq } from '@/engine/grade'
import { evaluateAnswer, generateMission } from '@/ai/gemini'
import { toUserMessage } from '@/lib/format'
import { log } from '@/lib/log'
import type { World } from '@/app/useWorld'

export type MissionPhase = 'loading' | 'playing' | 'grading' | 'done' | 'error'

/**
 * The mission state machine: generate, present, grade, advance, summarise.
 * Lives apart from the screen so Mission.tsx renders states instead of managing
 * them — the same split useWorld establishes for learner state.
 */
export function useMission(
  node: WorldNode,
  world: World,
  type: Mission['type'],
  focusSkill?: string,
) {
  const [mission, setMission] = useState<Mission | null>(null)
  const [phase, setPhase] = useState<MissionPhase>('loading')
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
        setError(toUserMessage(e))
        setPhase('error')
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- state is read at generation time only; depending on it would regenerate the mission after every answer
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
      world.record(local, opts).catch((e) => log.error('failed to persist progress', e))
      evaluateAnswer({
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
        .catch(() => undefined) // enrichment is optional; the local verdict stands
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
      setError(toUserMessage(e))
      setPhase('error')
    }
  }

  function next() {
    setLast(null)
    if (mission && idx + 1 < mission.items.length) setIdx(idx + 1)
    else setPhase('done')
  }

  return { mission, phase, error, idx, item, evidences, last, before, submit, next }
}
