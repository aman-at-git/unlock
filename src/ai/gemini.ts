import { GoogleGenAI, Type } from '@google/genai'
import type { Evidence, Explanation, Graph, LearnerState, Mission } from '../types'
import { repairGraph, validateGraph } from '../engine/graph'
import { tidy } from './tidy'

const MODEL = 'gemini-3.1-flash-lite'

// Reads from Vite in the browser, or the environment under node — so the prompts can
// be exercised from the terminal (`npm run ai`) instead of only through the UI. The
// terminal scripts load .env.local via node's --env-file-if-exists, so the same
// VITE_GEMINI_API_KEY works everywhere; GEMINI_API_KEY is kept as an override.
const nodeEnv = (globalThis as { process?: { env?: Record<string, string> } }).process?.env
const apiKey =
  (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined) ??
  nodeEnv?.GEMINI_API_KEY ??
  nodeEnv?.VITE_GEMINI_API_KEY

if (!apiKey) {
  console.warn('[unlock] no Gemini key — set VITE_GEMINI_API_KEY in .env.local')
}
const ai = new GoogleGenAI({ apiKey: apiKey ?? '' })

// ---------------------------------------------------------------- schemas

const S = Type.STRING
const strArray = { type: Type.ARRAY, items: { type: S } }

const WORLD_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    subject: { type: S },
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: S },
          title: { type: S },
          emoji: { type: S },
          blurb: { type: S },
          level: { type: Type.INTEGER },
          prereqs: strArray,
          skills: strArray,
        },
        required: ['id', 'title', 'emoji', 'blurb', 'level', 'prereqs', 'skills'],
      },
    },
  },
  required: ['subject', 'nodes'],
}

const MISSION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: S },
    strategy: { type: S },
    prompt: { type: S },
    scenario: { type: S },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kind: { type: S, enum: ['mcq', 'short', 'build'] },
          question: { type: S },
          answer: { type: S },
          choices: strArray,
          tiles: strArray,
          skills: strArray,
        },
        // `answer` is required. Left optional, the model omits it perhaps half the
        // time and the item becomes ungradeable.
        required: ['kind', 'question', 'answer', 'skills'],
      },
    },
  },
  required: ['title', 'strategy', 'prompt', 'items'],
}

const EVIDENCE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    correct: { type: Type.BOOLEAN },
    // Array, not a map: responseSchema cannot express dynamic object keys.
    skillScores: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { skill: { type: S }, score: { type: Type.NUMBER } },
        required: ['skill', 'score'],
      },
    },
    misconception: { type: S },
    feedback: { type: S },
    learnerConfidenceSignal: { type: Type.NUMBER },
  },
  required: ['correct', 'skillScores', 'feedback', 'learnerConfidenceSignal'],
}

const EXPLAIN_SCHEMA = {
  type: Type.OBJECT,
  properties: { text: { type: S }, strategy: { type: S } },
  required: ['text', 'strategy'],
}

// ---------------------------------------------------------------- core call

type Part = { text: string } | { inlineData: { mimeType: string; data: string } }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The API tells us how long to wait; prefer that over guessing. */
function retryAfterMs(err: unknown, attempt: number): number {
  const m = /"retryDelay":\s*"(\d+(?:\.\d+)?)s"/.exec(String((err as Error)?.message ?? ''))
  if (m) return Math.ceil(parseFloat(m[1]) * 1000) + 500
  return Math.min(30_000, 2 ** attempt * 2000) + Math.random() * 500
}

const TRANSIENT = new Set([429, 500, 502, 503, 504])

/**
 * Survives the free tier's 15 requests/minute cap.
 *
 * Without this a burst — generating a world, then a diagnostic, then a mission —
 * throws a raw 429 straight into the UI. Quota is a matter of *when*, not *if*,
 * so waiting the interval the API asks for is the difference between a two second
 * pause and a dead demo.
 */
async function generateWithRetry(req: Parameters<typeof ai.models.generateContent>[0]) {
  const MAX = 4
  for (let attempt = 0; ; attempt++) {
    try {
      return await ai.models.generateContent(req)
    } catch (err) {
      const status = (err as { status?: number })?.status
      if (!status || !TRANSIENT.has(status) || attempt >= MAX - 1) throw err
      const wait = retryAfterMs(err, attempt)
      console.warn(`[unlock] ${status} from Gemini — retrying in ${Math.round(wait / 1000)}s`)
      await sleep(wait)
    }
  }
}

/**
 * The single seam between the app and Gemini. Retry, JSON parsing and schema
 * enforcement all live here so no component ever touches the SDK directly.
 */
async function callAI<T>(
  system: string,
  parts: Part[],
  schema: object,
  validate?: (v: T) => string | null,
): Promise<T> {
  let lastErr = ''

  for (let attempt = 0; attempt < 2; attempt++) {
    const contents = [
      {
        role: 'user',
        parts: lastErr
          ? [...parts, { text: `Your last reply was rejected: ${lastErr}. Fix it.` }]
          : parts,
      },
    ]

    const res = await generateWithRetry({
      model: MODEL,
      contents,
      config: {
        systemInstruction: system,
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.7,
      },
    })

    const raw = res.text
    if (!raw) {
      lastErr = 'empty response'
      continue
    }

    let parsed: T
    try {
      parsed = JSON.parse(raw) as T
    } catch {
      lastErr = 'not valid JSON'
      continue
    }

    const problem = validate?.(parsed)
    if (problem) {
      lastErr = problem
      continue
    }
    return parsed
  }

  throw new Error(`Gemini failed after 2 attempts: ${lastErr}`)
}

// ---------------------------------------------------------------- 1. world

const WORLD_SYSTEM = `You design knowledge graphs for a learning game.

Given a learner's goal, output a graph of concepts tailored SPECIFICALLY to that goal.
Two learners with different goals in the same subject must get visibly different graphs.

Hard rules — a reply breaking any of these is rejected:
- EXACTLY 14 nodes.
- EXACTLY ONE node at level 0. That is the starting area, and it has NO prereqs.
- Levels are 0, 1, 2 or 3. Every level from 0..3 must have at least one node.
- prereqs may only reference node ids at a STRICTLY LOWER level. Max 3 prereqs per node.
- Every node above level 0 must have at least 1 prereq.
- ids are unique lowercase_snake_case.
- skills are lowercase_snake_case, 1-3 per node. REUSE the same skill id across nodes
  wherever the same underlying ability is involved — that is what lets the app detect
  root causes. Aim for roughly 8 distinct skills total across the whole graph.
- title is a short evocative place name (2-3 words). blurb is one short sentence.
- emoji is a single emoji.
- subject is a short human-readable name for the field, in Title Case, shown to the
  learner. "Calculus for Engineering", never "calculus_for_engineering".`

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

/** Every item must be objectively markable — see ANSWERABLE. */
const ANSWERABLE = `
EVERY item must have ONE objectively correct answer that can be marked right or wrong.
Never ask how the learner feels, what they prefer, or what their situation is. Those
have no correct answer, and grading them would put invented numbers into the learner's
mastery record. Ask what is true, or what the right action is.`

// ---------------------------------------------------------------- 2. mission

const MISSION_SYSTEM = `You write short practice missions for a learning game.

THE MOST IMPORTANT RULE: the learner must actually practise the subject itself.
If the subject is a language, the items must contain REAL TEXT IN THAT LANGUAGE that
the learner has to read, choose between, assemble or produce. A quiz *about* the
language, written entirely in English, is worthless and will be rejected. Same for
any other subject: make them do the thing, not describe it.

Rules:
- 3 to 4 items, no more. A mission takes under two minutes.
- EVERY item needs "answer" — the correct response.
- "mcq": also needs "choices" (3-4 options). "answer" MUST be character-for-character
  one of the entries in "choices".
- "short": the learner types a free response. "answer" is the reference answer.
- "build": also needs "tiles" — the chunks to assemble, ALREADY SHUFFLED.
  "answer" is the correctly assembled string.
  * The answer must be built from AT LEAST 4 chunks — aim for 5-7 where the sentence
    naturally supports it. Never a two or three chunk answer: it orders itself by
    grammar and teaches nothing. Do not pad a short phrase into an unnatural one;
    choose a richer sentence instead.
  * ALSO include 2-3 DECOY tiles that do NOT appear in the answer and must be left
    unused: a wrong particle, a wrong tense of the same verb, a word that suits the
    topic but not this sentence, a plausible synonym. This is the part that makes the
    item hard — the learner has to know which pieces belong, not merely their order.
    Decoys must be tempting. Never nonsense.
  * Tiles must NOT reveal their own order: no capital letter on the opening chunk, no
    full stop on the closing one. Someone who knows nothing about the subject should
    not be able to reassemble the sentence from punctuation alone.
  * Chunks are meaningful units — a word, a particle, a short phrase.
- Every item lists the skills it exercises, chosen ONLY from the skill ids given.
- Match the difficulty to the learner's current mastery. Below 40%, stay very simple.
- Write any explanatory text in the strategy style you are told to use. The strategy
  shapes HOW you write; it is never mentioned to the learner. Do not prefix or number
  questions ("Example 1:", "Analogy:", "Question 2:") — just ask the question.
${ANSWERABLE}`

type Items = { items: Mission['items'] }

/** Correctness only — an item failing this is unusable. */
function basicItems(v: Items): string | null {
  if (!v.items?.length) return 'items was empty'
  for (const it of v.items) {
    if (!it.answer) return `item "${it.question}" has no answer`
    if (it.kind === 'mcq' && !it.choices?.includes(it.answer))
      return `mcq "${it.question}": answer "${it.answer}" is not one of the choices`
    if (it.kind === 'build' && !it.tiles?.length) return `build item "${it.question}" has no tiles`
  }
  return null
}

/**
 * Correctness plus difficulty.
 *
 * Difficulty here is SELECTION, not ordering: choosing the right 4 chunks out of 12
 * is harder than sequencing 5 you know all belong. So decoys are the rule that
 * matters, and the chunk floor stays low enough that a naturally short phrase
 * ("ramen o kudasai") isn't padded into something no one would say.
 *
 * Enforced as a retry rather than a hard failure — see generateMission.
 */
function strictItems(v: Items): string | null {
  const basic = basicItems(v)
  if (basic) return basic

  for (const it of v.items) {
    if (it.kind !== 'build') continue
    const answer = it.answer.toLowerCase()
    const tiles = it.tiles ?? []
    const used = tiles.filter((t) => t && answer.includes(t.toLowerCase()))
    const decoys = tiles.length - used.length

    if (used.length < 4)
      return `build item "${it.question}" assembles from only ${used.length} chunks — pick a richer sentence needing at least 4`
    if (decoys < 2)
      return `build item "${it.question}" has ${decoys} decoy tiles — add 2-3 plausible tiles that are NOT part of the answer`
  }
  return null
}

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
    callAI<Omit<Mission, 'type' | 'nodeId'>>(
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

  let out: Omit<Mission, 'type' | 'nodeId'>
  try {
    out = await attempt(true)
  } catch {
    // Difficulty is a preference, not a requirement. If the model still can't produce
    // decoys after two tries, an easy mission beats an error screen mid-demo.
    console.warn('[unlock] falling back to a basic mission — difficulty rules not met')
    out = await attempt(false)
  }

  // Trust our own label, not the model's — it tends to return a paragraph here, and
  // this string is a key in the learner's strategy scoreboard.
  return { ...out, items: tidy(out.items), strategy, type, nodeId: node.id }
}

// ------------------------------------------------------- 2b. diagnostic opener

const DIAG_SYSTEM = `You write a short placement check for a brand-new learner.

Same hard rule as missions: the learner must engage with the SUBJECT ITSELF. For a
language, that means real text in that language.

- Exactly 6 items, ordered EASIEST FIRST and getting harder.
- Each item targets exactly ONE skill id from the list given, and every skill in the
  list must be covered at least once before any is repeated.
- Prefer "mcq" — this is a quick check, not practice. At most 2 "short" items.
- EVERY item needs "answer". For mcq, "answer" must match one of "choices" exactly.
- Wrong options should be plausible mistakes a real beginner makes, not nonsense.
  That is what lets us tell a gap from a slip.
${ANSWERABLE}`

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
    (v) => {
      if (!v.items?.length) return 'items was empty'
      for (const it of v.items) {
        if (!it.answer) return `item "${it.question}" has no answer`
        if (it.kind === 'mcq' && !it.choices?.includes(it.answer))
          return `mcq "${it.question}": answer is not among the choices`
      }
      return null
    },
  )
  return tidy(out.items)
}

// ---------------------------------------------------------------- 3. evaluate

const EVAL_SYSTEM = `You grade a learner's answer and report EVIDENCE ONLY.

Never report progress, mastery changes or unlocks — the application computes those.

If a reference answer is given, it is GROUND TRUTH. Judge correctness against it, not
against your own opinion of what the answer should have been.

- skillScores: one entry per skill the item exercises, 0..1 for how well this answer
  demonstrated that skill. Be honest; partial credit is expected and useful.
- misconception: a short specific description of the WRONG RULE the learner seems to be
  applying, or null if there isn't one. "confused は and を" not "made a mistake".
- feedback: two sentences max, warm, addressed to the learner, and specific.
- learnerConfidenceSignal: 0..1, how confident they SOUNDED. Judge this ONLY from real
  evidence — hedging words ("I think", "maybe", "not sure"), or hesitation and falling
  intonation in audio. Typed text with no hedging carries no signal at all: return
  exactly 0.5. Never infer confidence from whether the answer was right.

If audio is attached, also judge meaning, vocabulary and grammar from the speech.
Comment on pronunciation in words if relevant, but never score it numerically.`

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
  const learnerAnswer = args.learnerAnswer.slice(0, 2000)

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

const EXPLAIN_SYSTEM = `You re-teach a concept to a stuck learner.

You are told which strategies have ALREADY been tried. Do not repeat them — switch
approach entirely. Under 120 words. Plain language. No preamble, no "sure!".
Report which strategy you used.`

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
