import type { Evidence, Graph, LearnerState, Visibility, WorldNode } from '../types'
import { ancestors, nodeById } from './graph'

/** Mastery a prereq must reach before it stops gating its children. */
export const UNLOCK_THRESHOLD = 0.7

/** Gap between claimed confidence and actual mastery that counts as overconfident. */
export const OVERCONFIDENCE_GAP = 0.3

/** EMA learning rate for a skill's first few attempts vs. the steady state. */
const EMA_ALPHA_EARLY = 0.45
const EMA_ALPHA_STEADY = 0.25
const EARLY_ATTEMPTS = 3

/** EMA rate for the learner's self-reported confidence. */
const CONFIDENCE_ALPHA = 0.35

/** Upstream mastery at or above this means the struggle is with the node itself. */
const ROOT_CAUSE_CUTOFF = 0.6

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

export function emptyState(): LearnerState {
  return { skills: {}, confidence: {}, strategyScores: {}, unlocked: [], failures: {} }
}

export function masteryOf(state: LearnerState, skill: string): number {
  return state.skills[skill]?.p ?? 0
}

/** A node's mastery is the mean of the skills it trains. */
export function nodeMastery(node: WorldNode, state: LearnerState): number {
  if (!node.skills.length) return 0
  return node.skills.reduce((sum, s) => sum + masteryOf(state, s), 0) / node.skills.length
}

// ---------------------------------------------------------------- mastery

/**
 * Exponential moving average, not Bayesian Knowledge Tracing.
 *
 * Early evidence moves the needle harder, which is both pedagogically defensible
 * (you learn most from your first few attempts at something) and gives the demo
 * the visible 41% -> 73% jump without faking anything.
 */
function nextP(prev: number, n: number, score: number): number {
  const alpha = n < EARLY_ATTEMPTS ? EMA_ALPHA_EARLY : EMA_ALPHA_STEADY
  return clamp01(prev + alpha * (score - prev))
}

/**
 * Folds one graded answer into the learner model. Pure — returns a new state.
 *
 * This is the function that owns mastery. Gemini reports evidence; nothing it
 * returns is written to state without passing through here.
 */
export function applyEvidence(
  state: LearnerState,
  evidence: Evidence,
  opts: {
    nodeId?: string
    strategy?: string
    /**
     * The learner's own "how sure are you?" answer, 0..1.
     *
     * Preferred over the model's read whenever we have it. A model cannot tell how
     * confident someone is from typed text — asking it to guess produced a steady
     * stream of 1.0s, which would make overconfidence detection fire on noise.
     */
    selfConfidence?: number
  } = {},
): LearnerState {
  const skills = { ...state.skills }
  const confidence = { ...state.confidence }
  const strategyScores = { ...state.strategyScores }

  let deltaSum = 0

  for (const { skill, score } of evidence.skillScores ?? []) {
    const prev = skills[skill] ?? { p: 0, n: 0 }
    const p = nextP(prev.p, prev.n, clamp01(score))
    deltaSum += p - prev.p
    skills[skill] = { p, n: prev.n + 1 }

    // Confidence is tracked separately from knowledge — that separation is what
    // makes overconfidence detectable at all.
    const prevConf = confidence[skill]
    const signal = clamp01(opts.selfConfidence ?? evidence.learnerConfidenceSignal ?? 0.5)
    confidence[skill] =
      prevConf === undefined ? signal : prevConf + CONFIDENCE_ALPHA * (signal - prevConf)
  }

  // Credit whichever teaching strategy preceded this answer.
  if (opts.strategy) {
    strategyScores[opts.strategy] =
      (strategyScores[opts.strategy] ?? 0) + Math.round(deltaSum * 100)
  }

  const failures = { ...state.failures }
  if (opts.nodeId) {
    failures[opts.nodeId] = evidence.correct ? 0 : (failures[opts.nodeId] ?? 0) + 1
  }

  return { ...state, skills, confidence, strategyScores, failures }
}

// ---------------------------------------------------------------- unlocking

/** Deterministic. No AI involved, by design. */
export function isUnlocked(node: WorldNode, graph: Graph, state: LearnerState): boolean {
  if (node.level === 0) return true // starting area is always open

  // Territory never closes. Mastery drifts down when you get things wrong, and
  // without this an area you already opened would silently re-lock — the map
  // shrinking under you reads as a bug, not as feedback.
  if (state.unlocked.includes(node.id)) return true

  return node.prereqs.every((pid) => {
    const p = nodeById(graph, pid)
    return p ? nodeMastery(p, state) >= UNLOCK_THRESHOLD : false
  })
}

/** Why a node is still locked, for display on the card. */
export function lockReasons(
  node: WorldNode,
  graph: Graph,
  state: LearnerState,
): { title: string; have: number; need: number }[] {
  return node.prereqs
    .map((pid) => nodeById(graph, pid))
    .filter((p): p is WorldNode => !!p)
    .map((p) => ({ title: p.title, have: nodeMastery(p, state), need: UNLOCK_THRESHOLD }))
    .filter((r) => r.have < r.need)
}

/** Node ids currently unlocked. Compared against state.unlocked to fire the reveal. */
export function computeUnlocked(graph: Graph, state: LearnerState): string[] {
  return graph.nodes.filter((n) => isUnlocked(n, graph, state)).map((n) => n.id)
}

export function newlyUnlocked(graph: Graph, state: LearnerState): string[] {
  const now = computeUnlocked(graph, state)
  return now.filter((id) => !state.unlocked.includes(id))
}

// ---------------------------------------------------------------- fog of war

/**
 * Derived, never stored.
 *
 *   UNLOCKED  playable
 *   LOCKED    on the frontier — shown with what it needs, which is the motivating bit
 *   FOGGED    one step past the frontier — blurred "???"
 *   HIDDEN    not rendered
 *
 * Recursion terminates because prereqs always sit at a strictly lower level.
 */
export function visibilityMap(graph: Graph, state: LearnerState): Record<string, Visibility> {
  const out: Record<string, Visibility> = {}

  const visit = (node: WorldNode): Visibility => {
    if (out[node.id]) return out[node.id]

    if (isUnlocked(node, graph, state)) return (out[node.id] = 'UNLOCKED')

    const parents = node.prereqs
      .map((pid) => nodeById(graph, pid))
      .filter((p): p is WorldNode => !!p)
      .map(visit)

    if (parents.every((v) => v === 'UNLOCKED')) return (out[node.id] = 'LOCKED')
    if (parents.some((v) => v === 'LOCKED')) return (out[node.id] = 'FOGGED')
    return (out[node.id] = 'HIDDEN')
  }

  for (const n of [...graph.nodes].sort((a, b) => a.level - b.level)) visit(n)
  return out
}

// ---------------------------------------------------------------- root cause

/**
 * The headline feature, and deliberately NOT a Gemini call.
 *
 * When a learner fails a node twice, the real blocker is usually upstream. Walking
 * the prereq closure and returning the weakest skill is something we can actually
 * defend on stage — asking a model to diagnose it off five data points would just
 * produce a confident guess. Gemini's only job is to write questions about whatever
 * this returns.
 */
export function findRootCause(
  nodeId: string,
  graph: Graph,
  state: LearnerState,
): { skill: string; node: WorldNode; mastery: number } | null {
  const upstream = ancestors(graph, nodeId)
  if (!upstream.length) return null

  let worst: { skill: string; node: WorldNode; mastery: number } | null = null

  for (const node of upstream) {
    for (const skill of node.skills) {
      const m = masteryOf(state, skill)
      if (!worst || m < worst.mastery) worst = { skill, node, mastery: m }
    }
  }

  // Everything upstream is solid — the difficulty really is with this concept itself.
  if (worst && worst.mastery >= ROOT_CAUSE_CUTOFF) return null
  return worst
}

export const FAILURES_BEFORE_PROBE = 2

export function shouldProbe(nodeId: string, state: LearnerState): boolean {
  return (state.failures[nodeId] ?? 0) >= FAILURES_BEFORE_PROBE
}

// ---------------------------------------------------------------- confidence

/** Skills the learner is surer of than they should be. */
export function overconfidentSkills(state: LearnerState): string[] {
  return Object.keys(state.confidence).filter(
    (s) => (state.confidence[s] ?? 0) - masteryOf(state, s) > OVERCONFIDENCE_GAP,
  )
}

/** The strategy that has served this learner best so far. */
export function bestStrategy(state: LearnerState, fallback: string): string {
  const entries = Object.entries(state.strategyScores)
  if (!entries.length) return fallback
  return entries.sort((a, b) => b[1] - a[1])[0][0]
}
