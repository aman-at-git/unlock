/**
 * Vitest coverage of the deterministic core. The exhaustive assertion list lives in
 * selftest.ts (`npm run engine`, kept dependency-free for speed); this suite covers
 * the same load-bearing behaviours in a form CI and IDEs understand, plus the local
 * MCQ grader.
 */
import { describe, expect, it } from 'vitest'
import { FIXTURE_GRAPH as G } from '@/engine/fixture'
import { validateGraph, repairGraph, ancestors, allSkills, nodeById } from '@/engine/graph'
import {
  applyEvidence,
  computeUnlocked,
  emptyState,
  findRootCause,
  isUnlocked,
  masteryOf,
  overconfidentSkills,
  shouldProbe,
  visibilityMap,
  UNLOCK_THRESHOLD,
} from '@/engine/engine'
import { gradeMcq, isMcqCorrect, MCQ_CORRECT_SCORE, MCQ_WRONG_SCORE } from '@/engine/grade'
import { answer, drill, JAPANESE_BUILD_ITEM, LEAKY_BUILD_ITEM, MCQ_ITEM } from '@/engine/testkit'
import { deTell, leaksOrder } from '@/ai/tidy'
import { demoState } from '@/app/demo'
import { STRATEGIES } from '@/types'

describe('graph validation and repair', () => {
  it('accepts the fixture', () => {
    expect(validateGraph(G.nodes)).toBeNull()
  })

  it('rejects structural damage', () => {
    expect(validateGraph(G.nodes.slice(0, 12))).not.toBeNull() // wrong count
    expect(
      validateGraph(G.nodes.map((n) => (n.id === 'numbers' ? { ...n, prereqs: ['nope'] } : n))),
    ).not.toBeNull() // unknown prereq
    expect(
      validateGraph(
        G.nodes.map((n) => (n.id === 'greetings' ? { ...n, prereqs: ['restaurant'] } : n)),
      ),
    ).not.toBeNull() // edge pointing down-level
  })

  it('repairs an invented prereq id without losing nodes', () => {
    const broken = G.nodes.map((n) =>
      n.id === 'restaurant' ? { ...n, prereqs: ['reading_fluency'] } : n,
    )
    const fixed = repairGraph(broken)
    expect(validateGraph(fixed)).toBeNull()
    expect(fixed).toHaveLength(G.nodes.length)
  })

  it('never mutates its input', () => {
    const input = G.nodes.map((n) => ({ ...n, prereqs: [...n.prereqs] }))
    const snapshot = JSON.stringify(input)
    repairGraph(input)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('indexes nodes by id', () => {
    expect(nodeById(G, 'restaurant')?.id).toBe('restaurant')
    expect(nodeById(G, 'missing')).toBeUndefined()
  })
})

describe('mastery model', () => {
  it('converges up under success and decays under failure, clamped to 0..1', () => {
    let s = emptyState()
    s = drill(s, ['vocabulary'], 1, 7)
    expect(masteryOf(s, 'vocabulary')).toBeGreaterThan(0.9)
    expect(masteryOf(s, 'vocabulary')).toBeLessThanOrEqual(1)
    s = drill(s, ['vocabulary'], 0, 8)
    expect(masteryOf(s, 'vocabulary')).toBeLessThan(0.2)
    expect(masteryOf(s, 'vocabulary')).toBeGreaterThanOrEqual(0)
  })

  it('unlocks at exactly the threshold', () => {
    const greet = nodeById(G, 'greetings')
    if (!greet) throw new Error('fixture is missing the greetings node')
    const t = emptyState()
    t.skills['vocabulary'] = { p: UNLOCK_THRESHOLD - 0.001, n: 5 }
    expect(isUnlocked(greet, G, t)).toBe(false)
    t.skills['vocabulary'] = { p: UNLOCK_THRESHOLD, n: 5 }
    expect(isUnlocked(greet, G, t)).toBe(true)
  })
})

describe('fog of war', () => {
  it('classifies every node into the four visual states', () => {
    const vis = visibilityMap(G, emptyState())
    expect(vis['survival_words']).toBe('UNLOCKED')
    expect(vis['greetings']).toBe('LOCKED')
    expect(vis['sentence_building']).toBe('FOGGED')
    expect(vis['restaurant']).toBe('HIDDEN')
    expect(Object.keys(vis)).toHaveLength(G.nodes.length)
  })
})

describe('root cause', () => {
  it('finds the weakest upstream skill', () => {
    let r = emptyState()
    r = drill(r, ['vocabulary'], 1, 5)
    r = drill(r, ['politeness'], 1, 5)
    r = drill(r, ['particles'], 0.1, 4)
    r = drill(r, ['sentence_order'], 0.9, 4)
    const cause = findRootCause('polite_requests', G, r)
    expect(cause?.skill).toBe('particles')
    expect(cause?.node.id).toBe('particles')
  })

  it('stays silent when upstream is solid', () => {
    let strong = emptyState()
    for (const skill of allSkills(G)) strong = drill(strong, [skill], 1, 5)
    expect(findRootCause('restaurant', G, strong)).toBeNull()
  })

  it('walks the full prereq closure', () => {
    expect(ancestors(G, 'restaurant').length).toBeGreaterThan(3)
  })
})

describe('confidence and probing', () => {
  it('detects overconfidence from the gap, not the score', () => {
    let c = emptyState()
    c = drill(c, ['particles'], 0.1, 4)
    for (let i = 0; i < 4; i++) c = applyEvidence(c, answer(['particles'], 0.1, false, 0.95))
    expect(overconfidentSkills(c)).toContain('particles')
  })

  it('arms the probe after two misses and resets on success', () => {
    let f = emptyState()
    f = applyEvidence(f, answer(['particles'], 0.2, false), { nodeId: 'particles' })
    f = applyEvidence(f, answer(['particles'], 0.2, false), { nodeId: 'particles' })
    expect(shouldProbe('particles', f)).toBe(true)
    f = applyEvidence(f, answer(['particles'], 0.9, true), { nodeId: 'particles' })
    expect(shouldProbe('particles', f)).toBe(false)
  })
})

describe('gradeMcq — local, deterministic multiple choice', () => {
  const item = MCQ_ITEM

  it('grades the right pick correct with the floor score', () => {
    const ev = gradeMcq(item, 'を', item.skills)
    expect(ev.correct).toBe(true)
    expect(ev.skillScores).toEqual([{ skill: 'particles', score: MCQ_CORRECT_SCORE }])
  })

  it('grades a wrong pick incorrect but with partial credit', () => {
    const ev = gradeMcq(item, 'は', item.skills)
    expect(ev.correct).toBe(false)
    expect(ev.skillScores).toEqual([{ skill: 'particles', score: MCQ_WRONG_SCORE }])
    expect(ev.feedback).toContain('を') // names the right answer
  })

  it('tolerates surrounding whitespace', () => {
    expect(isMcqCorrect(item, '  を  ')).toBe(true)
  })

  it('carries no confidence signal — the learner self-report wins', () => {
    expect(gradeMcq(item, 'を', item.skills).learnerConfidenceSignal).toBe(0.5)
  })
})

describe('build tiles must not leak their own order', () => {
  it('de-tells the leaky item and keeps answer/tiles consistent', () => {
    expect(leaksOrder(LEAKY_BUILD_ITEM)).toBe(true)
    const clean = deTell(LEAKY_BUILD_ITEM)
    expect(leaksOrder(clean)).toBe(false)
    expect(clean.tiles!.every((t) => clean.answer.includes(t))).toBe(true)
  })

  it('passes non-cased scripts through unchanged', () => {
    const ja = deTell(JAPANESE_BUILD_ITEM)
    expect(ja.answer).toBe('私は りんごを 食べます')
    expect(ja.tiles).toHaveLength(3)
  })
})

describe('seeded demo state', () => {
  it('shows every visual state and arms the demo beats', () => {
    const { graph, state } = demoState()
    const vis = visibilityMap(graph, state)
    const count = (v: string) => Object.values(vis).filter((x) => x === v).length
    expect(count('UNLOCKED')).toBeGreaterThan(0)
    expect(count('LOCKED')).toBeGreaterThan(0)
    expect(count('FOGGED')).toBeGreaterThan(0)
    expect(overconfidentSkills(state)).toContain('particles')
    expect(shouldProbe('polite_requests', state)).toBe(true)
    expect(findRootCause('polite_requests', graph, state)?.skill).toBe('particles')
  })

  it('only seeds real strategy names', () => {
    const { state } = demoState()
    for (const key of Object.keys(state.strategyScores)) {
      expect(STRATEGIES).toContain(key)
    }
  })

  it('fixing the root cause visibly opens the map', () => {
    const { graph, state } = demoState()
    const before = computeUnlocked(graph, state).length
    const after = computeUnlocked(graph, {
      ...state,
      skills: { ...state.skills, particles: { p: 0.85, n: 8 } },
    }).length
    expect(after - before).toBeGreaterThanOrEqual(2)
  })
})
