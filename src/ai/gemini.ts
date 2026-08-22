/**
 * The app-facing AI API: five functions, one per thing the product asks of Gemini.
 * Transport, retries and schema enforcement live in ./client; prompt text in
 * ./prompts; output checks in ./validators. Nothing outside src/ai touches the SDK.
 */
import type { Evidence, Explanation, Graph, LearnerState, Mission } from '@/types'
import { repairGraph, validateGraph } from '@/engine/graph'
import { MAX_PROMPTED_ANSWER_LENGTH } from '@/lib/limits'
import { log } from '@/lib/log'
import { callAI, type Part } from '@/ai/client'
import { EVIDENCE_SCHEMA, EXPLAIN_SCHEMA, MISSION_SCHEMA, WORLD_SCHEMA } from '@/ai/schemas'
import {
  DIAG_SYSTEM,
  EVAL_SYSTEM,
  EXPLAIN_SYSTEM,
  MISSION_SYSTEM,
  WORLD_SYSTEM,
} from '@/ai/prompts'
import { basicItems, strictItems } from '@/ai/validators'
import { tidy } from '@/ai/tidy'

// ---------------------------------------------------------------- 1. world

export async function generateWorld(goal: string): Promise<Graph> {
  const out = await callAI<{ subject: string; nodes: Graph['nodes'] }>(
    WORLD_SYSTEM,
    [{ text: `Learner's goal: "${goal}"` }],
    WORLD_SCHEMA,
    // Repair the mechanical faults first; only reject for damage we cannot fix,
    // which keeps the common case to a single API round trip.
    (v) => validateGraph((v.nodes = repairGraph(v.nodes ?? []))),
  )
  return { goal, subject: out.subject, nodes: out.nodes }
}

// ---------------------------------------------------------------- 2. mission

/** What the model actually returns for a mission; the app adds the rest. */
type MissionDraft = { scenario?: string; items: Mission['items'] }

export async function generateMission(
  node: { id: string; title: string; blurb: string; skills: string[] },
  state: LearnerState,
  strategy: string,
  type: Mission['type'] = 'challenge',
  context: { subject: string; goal: string } = { subject: '', goal: '' },
): Promise<Mission> {
  const mastery = node.skills
    .map((s) => `${s}: ${Math.round((state.skills[s]?.p ?? 0.3) * 100)}%`)
    .join(', ')

  const ask =
    type === 'roleplay'
      ? `Write a ROLEPLAY mission for "${node.title}". Give a one-line scenario the learner
         is dropped into, and 3 "short" items that are the things they must say out loud.`
      : type === 'build'
        ? `Write a BUILD mission for "${node.title}". All items must be kind "build".`
        : `Write a CHALLENGE mission for "${node.title}". Mix "mcq" and "short" items.`

  const attempt = (strict: boolean) =>
    callAI<MissionDraft>(
      MISSION_SYSTEM,
      [
        {
          text: `${ask}

SUBJECT BEING TAUGHT: ${context.subject || 'general knowledge'}
The learner's goal: ${context.goal || 'unspecified'}

Concept: ${node.title} — ${node.blurb}
Available skill ids: ${node.skills.join(', ')}
Learner's current mastery: ${mastery}
Teaching strategy to use: ${strategy}`,
        },
      ],
      MISSION_SCHEMA,
      strict ? strictItems : basicItems,
    )

  let out: MissionDraft
  try {
    out = await attempt(true)
  } catch {
    // Difficulty is a preference, not a requirement. If the model still can't produce
    // decoys after two tries, an easy mission beats an error screen mid-demo.
    log.warn('falling back to a basic mission — difficulty rules not met')
    out = await attempt(false)
  }

  // The strategy label is ours, never echoed back from the model — it is a key in
  // the learner's strategy scoreboard and must match exactly.
  return { ...out, items: tidy(out.items), strategy, type, nodeId: node.id }
}

// ------------------------------------------------------- 2b. diagnostic opener

export async function generateDiagnostic(
  context: { subject: string; goal: string },
  skills: string[],
): Promise<Mission['items']> {
  const out = await callAI<{ items: Mission['items'] }>(
    DIAG_SYSTEM,
    [
      {
        text: `SUBJECT: ${context.subject}
Learner's goal: ${context.goal}
Skill ids to cover: ${skills.join(', ')}`,
      },
    ],
    MISSION_SCHEMA,
    basicItems,
  )
  return tidy(out.items)
}

// ---------------------------------------------------------------- 3. evaluate

export async function evaluateAnswer(args: {
  question: string
  expected?: string
  learnerAnswer: string
  skills: string[]
  audio?: { mimeType: string; data: string }
}): Promise<Evidence> {
  // Nothing was submitted. Decided here rather than sent to the model: with an
  // empty answer and no audio there is nothing to judge, and the model was happily
  // returning correct=true with full marks.
  if (!args.learnerAnswer.trim() && !args.audio) {
    return {
      correct: false,
      skillScores: args.skills.map((skill) => ({ skill, score: 0 })),
      misconception: null,
      feedback: 'Nothing came through — give it a try before moving on.',
      learnerConfidenceSignal: 0.5,
    }
  }

  // Belt-and-braces length cap: the UI already limits input, but this seam is the
  // last line between arbitrary text and token spend.
  const learnerAnswer = args.learnerAnswer.slice(0, MAX_PROMPTED_ANSWER_LENGTH)

  const parts: Part[] = [
    {
      text: `Question: ${args.question}
${args.expected ? `Reference answer: ${args.expected}` : ''}
Skills exercised: ${args.skills.join(', ')}
Learner's answer: ${learnerAnswer || '(spoken — listen to the attached audio)'}`,
    },
  ]
  if (args.audio) parts.push({ inlineData: args.audio })

  return callAI<Evidence>(EVAL_SYSTEM, parts, EVIDENCE_SCHEMA, (v) =>
    Array.isArray(v.skillScores) ? null : 'skillScores must be an array',
  )
}

// ---------------------------------------------------------------- 4. explain

export async function explain(
  concept: string,
  strategy: string,
  alreadyTried: string[],
): Promise<Explanation> {
  return callAI<Explanation>(
    EXPLAIN_SYSTEM,
    [
      {
        text: `Concept: ${concept}
Strategy to use now: ${strategy}
Already tried (do not repeat): ${alreadyTried.join(', ') || 'nothing yet'}`,
      },
    ],
    EXPLAIN_SCHEMA,
  )
}
