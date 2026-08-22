/**
 * Engine self-test. No network, no React, no Firebase.
 *   npm run engine
 *
 * Exists because the engine is the part that must not break during the demo, and
 * clicking through a browser to check mastery math is too slow to do often.
 */
import { FIXTURE_GRAPH as G } from './fixture'
import { validateGraph, repairGraph, ancestors, allSkills } from './graph'
import {
  applyEvidence,
  computeUnlocked,
  emptyState,
  findRootCause,
  isUnlocked,
  lockReasons,
  masteryOf,
  nodeMastery,
  overconfidentSkills,
  shouldProbe,
  visibilityMap,
} from './engine'
import { gradeMcq, isMcqCorrect, MCQ_CORRECT_SCORE, MCQ_WRONG_SCORE } from './grade'
import { deTell, leaksOrder } from '../ai/tidy'
import { demoState } from '../app/demo'
import type { Evidence, LearnerState, MissionItem } from '../types'

let failed = 0
const check = (label: string, cond: boolean, detail = '') => {
  console.log(`${cond ? '  ok  ' : ' FAIL '} ${label}${detail ? ` — ${detail}` : ''}`)
  if (!cond) failed++
}

const answer = (skills: string[], score: number, correct = score >= 0.6, conf = 0.5): Evidence => ({
  correct,
  skillScores: skills.map((skill) => ({ skill, score })),
  misconception: null,
  feedback: '',
  learnerConfidenceSignal: conf,
})

const drill = (s: LearnerState, skills: string[], score: number, times: number) => {
  for (let i = 0; i < times; i++) s = applyEvidence(s, answer(skills, score))
  return s
}

console.log('\n── graph')
check('fixture validates', validateGraph(G.nodes) === null, validateGraph(G.nodes) ?? '')
check('14 nodes', G.nodes.length === 14)
check('~8 distinct skills', allSkills(G).length === 8, `${allSkills(G).length}`)
check(
  'restaurant has upstream',
  ancestors(G, 'restaurant').length > 3,
  `${ancestors(G, 'restaurant').length} ancestors`,
)

console.log('\n── malformed graphs are rejected')
check(
  'cycle-ish edge caught',
  validateGraph(
    G.nodes.map((n) => (n.id === 'greetings' ? { ...n, prereqs: ['restaurant'] } : n)),
  ) !== null,
)
check('wrong node count caught', validateGraph(G.nodes.slice(0, 12)) !== null)
check(
  'unknown prereq caught',
  validateGraph(G.nodes.map((n) => (n.id === 'numbers' ? { ...n, prereqs: ['nope'] } : n))) !==
    null,
)
check(
  'two roots caught',
  validateGraph(G.nodes.map((n) => (n.id === 'numbers' ? { ...n, level: 0, prereqs: [] } : n))) !==
    null,
)

console.log('\n── graph repair (the faults the model actually makes)')
const withGhostEdge = G.nodes.map((n) =>
  n.id === 'restaurant' ? { ...n, prereqs: ['reading_fluency'] } : n,
)
const fixed = repairGraph(withGhostEdge)
check('invented prereq repaired', validateGraph(fixed) === null, validateGraph(fixed) ?? '')
check(
  'orphan reattached upward',
  (fixed.find((n) => n.id === 'restaurant')?.prereqs.length ?? 0) > 0,
  fixed.find((n) => n.id === 'restaurant')?.prereqs.join(','),
)
const twoRoots = repairGraph(
  G.nodes.map((n) => (n.id === 'numbers' ? { ...n, level: 0, prereqs: [] } : n)),
)
check('second root demoted', validateGraph(twoRoots) === null, validateGraph(twoRoots) ?? '')
const tooMany = repairGraph(
  G.nodes.map((n) =>
    n.id === 'restaurant'
      ? { ...n, prereqs: ['survival_words', 'greetings', 'numbers', 'hiragana'] }
      : n,
  ),
)
check('prereqs capped at 3', tooMany.find((n) => n.id === 'restaurant')!.prereqs.length === 3)
const sideways = repairGraph(
  G.nodes.map((n) => (n.id === 'shopping' ? { ...n, prereqs: ['listening_basics'] } : n)),
)
check('same-level edge removed', validateGraph(sideways) === null, validateGraph(sideways) ?? '')
check('a healthy graph is left valid', validateGraph(repairGraph(G.nodes)) === null)
check('repair never loses nodes', repairGraph(G.nodes).length === 14)

console.log('\n── mastery converges upward')
let s = emptyState()
check('starts at zero', masteryOf(s, 'vocabulary') === 0)
s = applyEvidence(s, answer(['vocabulary'], 1))
const afterOne = masteryOf(s, 'vocabulary')
check('first correct answer moves a lot', afterOne > 0.4, afterOne.toFixed(2))
s = drill(s, ['vocabulary'], 1, 6)
check(
  'repeated success approaches 1',
  masteryOf(s, 'vocabulary') > 0.9,
  masteryOf(s, 'vocabulary').toFixed(2),
)
s = drill(s, ['vocabulary'], 0, 8)
check(
  'repeated failure decays down',
  masteryOf(s, 'vocabulary') < 0.2,
  masteryOf(s, 'vocabulary').toFixed(2),
)
check('mastery stays in 0..1', masteryOf(s, 'vocabulary') >= 0 && masteryOf(s, 'vocabulary') <= 1)

console.log('\n── unlocking is deterministic')
let u = emptyState()
const root = G.nodes.find((n) => n.id === 'survival_words')!
const greet = G.nodes.find((n) => n.id === 'greetings')!
check('start area open immediately', isUnlocked(root, G, u))
check('greetings starts locked', !isUnlocked(greet, G, u))
check('lock reason names the blocker', lockReasons(greet, G, u)[0]?.title === 'Word Market')
u = drill(u, ['vocabulary'], 1, 5)
check(
  'greetings opens once vocabulary passes 70%',
  isUnlocked(greet, G, u),
  `vocab ${masteryOf(u, 'vocabulary').toFixed(2)}`,
)
check(
  'deep node still shut',
  !isUnlocked(
    G.nodes.find((n) => n.id === 'restaurant')!,
    G,
    u,
  ),
)
check('unlocked set grew', computeUnlocked(G, u).length > 1, `${computeUnlocked(G, u).length} open`)

console.log('\n── threshold is exactly 0.7')
const t = emptyState()
t.skills['vocabulary'] = { p: 0.699, n: 5 }
check('0.699 does not unlock', !isUnlocked(greet, G, t))
t.skills['vocabulary'] = { p: 0.7, n: 5 }
check('0.700 unlocks', isUnlocked(greet, G, t))

console.log('\n── fog of war')
const vis = visibilityMap(G, emptyState())
check('root is playable', vis['survival_words'] === 'UNLOCKED')
check('frontier is LOCKED, not hidden', vis['greetings'] === 'LOCKED')
check(
  'one step past frontier is FOGGED',
  vis['sentence_building'] === 'FOGGED',
  vis['sentence_building'],
)
check('far side of the map is HIDDEN', vis['restaurant'] === 'HIDDEN', vis['restaurant'])
check('every node classified', Object.keys(vis).length === 14)

console.log('\n── root cause')
let r = emptyState()
r = drill(r, ['vocabulary'], 1, 5)
r = drill(r, ['politeness'], 1, 5)
r = drill(r, ['particles'], 0.1, 4) // the real weakness
r = drill(r, ['sentence_order'], 0.9, 4)
const cause = findRootCause('polite_requests', G, r)
check(
  'finds the weakest upstream skill',
  cause?.skill === 'particles',
  cause ? `${cause.skill} @ ${cause.mastery.toFixed(2)}` : 'null',
)
check('names the node that teaches it', cause?.node.id === 'particles', cause?.node.id)

let strong = emptyState()
for (const skill of allSkills(G)) strong = drill(strong, [skill], 1, 5)
check('no false diagnosis when upstream is solid', findRootCause('restaurant', G, strong) === null)

console.log('\n── confidence is tracked apart from knowledge')
let c = emptyState()
c = drill(c, ['particles'], 0.1, 4)
for (let i = 0; i < 4; i++) c = applyEvidence(c, answer(['particles'], 0.1, false, 0.95))
check(
  'overconfidence detected',
  overconfidentSkills(c).includes('particles'),
  `mastery ${masteryOf(c, 'particles').toFixed(2)} vs confidence ${(c.confidence['particles'] ?? 0).toFixed(2)}`,
)
check('failures counted for probing', (c.failures['x'] ?? 0) === 0)
let f = emptyState()
f = applyEvidence(f, answer(['particles'], 0.2, false), { nodeId: 'particles' })
f = applyEvidence(f, answer(['particles'], 0.2, false), { nodeId: 'particles' })
check('two misses arms the probe', f.failures['particles'] === 2)
f = applyEvidence(f, answer(['particles'], 0.9, true), { nodeId: 'particles' })
check('a success resets the counter', f.failures['particles'] === 0)

console.log('\n── the demo beat: particles 41% -> 70%+')
let d = emptyState()
d.skills['particles'] = { p: 0.41, n: 4 }
const before = masteryOf(d, 'particles')
d = drill(d, ['particles'], 0.95, 3)
const after = masteryOf(d, 'particles')
check(
  'visible jump after a focused mission',
  after - before > 0.25,
  `${Math.round(before * 100)}% -> ${Math.round(after * 100)}%`,
)
check(
  'node mastery reflects it',
  nodeMastery(
    G.nodes.find((n) => n.id === 'particles')!,
    d,
  ) > 0.7,
)

console.log('\n── multiple choice is graded locally, never by the model')
const mcqItem: MissionItem = {
  kind: 'mcq',
  question: 'Which particle marks the object?',
  answer: 'を',
  choices: ['は', 'を', 'に'],
  skills: ['particles'],
}
const rightPick = gradeMcq(mcqItem, ' を ', mcqItem.skills)
check('right pick is correct (whitespace tolerated)', rightPick.correct)
check(
  'right pick scores the floor',
  rightPick.skillScores.every((s) => s.score === MCQ_CORRECT_SCORE),
)
const wrongPick = gradeMcq(mcqItem, 'は', mcqItem.skills)
check('wrong pick is incorrect', !wrongPick.correct)
check(
  'wrong pick keeps partial credit',
  wrongPick.skillScores.every((s) => s.score === MCQ_WRONG_SCORE),
)
check('feedback names the right answer', wrongPick.feedback.includes('を'))
check('no confidence invented from a tap', wrongPick.learnerConfidenceSignal === 0.5)
check(
  'isMcqCorrect matches the verdict',
  isMcqCorrect(mcqItem, 'を') && !isMcqCorrect(mcqItem, 'に'),
)

console.log('\n── build tiles must not give away their own order')
const leaky = {
  kind: 'build' as const,
  question: 'Arrange these steps to define a consistent savings habit.',
  answer: 'Transfer ten dollars every Friday to savings.',
  tiles: ['every Friday', 'Transfer ten dollars', 'to savings.'],
  skills: ['habits'],
}
check('the raw item leaks', leaksOrder(leaky))
const clean = deTell(leaky)
check('capital on the opening tile removed', !leaksOrder(clean), clean.tiles?.join(' | '))
check('terminal punctuation stripped', !clean.tiles?.some((t) => /[.!?]$/.test(t)))
check(
  'answer stays consistent with the tiles',
  clean.answer === 'transfer ten dollars every Friday to savings',
)
check(
  'tiles still compose the answer',
  clean.tiles!.every((t) => clean.answer.includes(t)),
)
check('a legitimate mid-sentence capital survives', clean.tiles!.includes('every Friday'))

// "I" is always capitalised in English, so it can't be lowered — every tile gets
// capitalised instead, which hides the opener just as well.
const pronoun = deTell({
  kind: 'build' as const,
  question: 'Assemble the expense.',
  answer: 'I pay eight hundred dollars for rent',
  tiles: ['for rent', 'I pay', 'eight hundred dollars'],
  skills: ['budgeting'],
})
check(
  'the pronoun I stays capitalised',
  pronoun.tiles!.includes('I pay'),
  pronoun.tiles?.join(' | '),
)
check(
  'so every tile is capitalised, hiding the opener',
  pronoun.tiles!.every((t) => t[0] === t[0].toUpperCase()),
)
check('and the answer is untouched', pronoun.answer === 'I pay eight hundred dollars for rent')

// Japanese has no case, so there is nothing to lower — it must pass through intact.
const ja = deTell({
  kind: 'build' as const,
  question: 'Build the sentence.',
  answer: '私は りんごを 食べます',
  tiles: ['食べます', '私は', 'りんごを'],
  skills: ['particles'],
})
check(
  'non-cased scripts pass through unchanged',
  ja.answer === '私は りんごを 食べます' && ja.tiles!.length === 3,
)

// Anything that isn't a build item must be returned untouched.
const mcq = deTell({
  kind: 'mcq' as const,
  question: 'Q',
  answer: 'A.',
  choices: ['A.', 'B.'],
  skills: ['x'],
})
check('mcq items are left alone', mcq.answer === 'A.' && mcq.choices?.[0] === 'A.')

console.log('\n── seeded demo state (the stage run)')
const { graph: dg, state: ds } = demoState()
const dvis = visibilityMap(dg, ds)
const count = (v: string) => Object.values(dvis).filter((x) => x === v).length
console.log(
  `  ${count('UNLOCKED')} unlocked · ${count('LOCKED')} locked · ${count('FOGGED')} fogged · ${count('HIDDEN')} hidden`,
)
check(
  'every visual state is on screen at once',
  count('UNLOCKED') > 0 && count('LOCKED') > 0 && count('FOGGED') > 0,
)
check(
  'particles is overconfident',
  overconfidentSkills(ds).includes('particles'),
  `mastery 41% vs confidence 89%`,
)
check('root-cause probe is armed', shouldProbe('polite_requests', ds))
const dcause = findRootCause('polite_requests', dg, ds)
check('and it points at particles', dcause?.skill === 'particles', dcause?.skill)

// The payoff: fixing particles must visibly open the map, not nudge one card.
const openBefore = computeUnlocked(dg, ds).length
const openAfter = computeUnlocked(dg, {
  ...ds,
  skills: { ...ds.skills, particles: { p: 0.85, n: 8 } },
}).length
check(
  'fixing particles unlocks more than one area',
  openAfter - openBefore >= 2,
  `${openBefore} -> ${openAfter} areas`,
)

console.log(failed === 0 ? '\n✅ engine ok\n' : `\n❌ ${failed} failing\n`)
process.exit(failed ? 1 : 0)
