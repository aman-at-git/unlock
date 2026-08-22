/**
 * Exercises all four prompts against the real API, from the terminal.
 *   npm run ai   (reads VITE_GEMINI_API_KEY from .env.local automatically)
 *
 * Generating two worlds from different goals in the same subject is also the
 * differentiator check — if these two come back structurally similar, the world
 * prompt is not doing its job.
 */
import {
  generateWorld,
  generateMission,
  generateDiagnostic,
  evaluateAnswer,
  explain,
} from '@/ai/gemini'
import { DIAGNOSTIC_ITEM_COUNT } from '@/ai/prompts'
import { allSkills, validateGraph } from '@/engine/graph'
import { emptyState } from '@/engine/engine'
import type { Graph } from '@/types'

const show = (g: Graph) => {
  console.log(`\n  subject: ${g.subject}   (${validateGraph(g.nodes) ?? 'valid'})`)
  for (let lvl = 0; lvl <= 3; lvl++) {
    const row = g.nodes.filter((n) => n.level === lvl)
    console.log(`  L${lvl}  ${row.map((n) => `${n.emoji} ${n.title}`).join('   ')}`)
  }
  console.log(`  skills: ${allSkills(g).join(', ')}`)
}

async function main(): Promise<void> {
  const t0 = Date.now()

  console.log('\n═══ 1. world generation ═══')
  const tokyo = await generateWorld('I want to learn Japanese for my trip to Tokyo')
  show(tokyo)

  const anime = await generateWorld('I want to learn Japanese because I watch anime')
  show(anime)

  const overlap = tokyo.nodes.filter((n) => anime.nodes.some((m) => m.id === n.id)).length
  console.log(
    `\n  shared node ids between the two worlds: ${overlap}/14 ${overlap < 7 ? '✅ meaningfully different' : '⚠️  too similar — tighten the prompt'}`,
  )

  console.log('\n═══ 2. mission generation ═══')
  const node = tokyo.nodes.find((n) => n.level === 1)
  if (!node) throw new Error('generated world has no level-1 node')
  const ctx = { subject: tokyo.subject, goal: tokyo.goal }
  const mission = await generateMission(node, emptyState(), 'real-world analogy', 'challenge', ctx)
  console.log(`  ${node.emoji} ${node.title} → challenge mission [${mission.strategy}]`)
  for (const it of mission.items) {
    console.log(`   • (${it.kind}) ${it.question}`)
    if (it.choices) console.log(`     choices: ${it.choices.join(' | ')}`)
    if (it.tiles) console.log(`     tiles:   ${it.tiles.join(' | ')}`)
    console.log(`     answer:  ${it.answer}`)
  }

  // The failure this catches: an entire "Japanese" mission written in English, which
  // is what happened before the subject was passed into the prompt.
  const hasJapanese = /[぀-ヿ一-龯]/
  const withJa = mission.items.filter(
    (it) =>
      hasJapanese.test(it.question) ||
      hasJapanese.test(it.answer) ||
      (it.choices ?? []).some((c) => hasJapanese.test(c)),
  ).length
  console.log(
    `\n  items containing actual Japanese: ${withJa}/${mission.items.length} ${withJa === mission.items.length ? '✅' : '⚠️  the learner is not practising the language'}`,
  )

  const badMcq = mission.items.filter((it) => it.kind === 'mcq' && !it.choices?.includes(it.answer))
  console.log(
    `  mcq answers present in their choices: ${badMcq.length === 0 ? 'all ✅' : `⚠️ ${badMcq.length} broken`}`,
  )

  const buildMission = await generateMission(node, emptyState(), 'worked example', 'build', ctx)
  console.log(`\n  build mission for ${node.title}:`)
  for (const it of buildMission.items) {
    console.log(`   • ${it.question}`)
    console.log(`     tiles: ${(it.tiles ?? []).join(' | ')}  →  ${it.answer}`)
  }

  console.log('\n═══ 2b. diagnostic opener ═══')
  const diagSkills = allSkills(tokyo).slice(0, DIAGNOSTIC_ITEM_COUNT)
  const diag = await generateDiagnostic(ctx, diagSkills)
  for (const it of diag)
    console.log(`   • [${it.skills[0]}] (${it.kind}) ${it.question}  →  ${it.answer}`)
  const covered = new Set(diag.map((it) => it.skills[0]))
  console.log(
    `\n  ${diag.length} questions, covering ${covered.size}/${diagSkills.length} skills ${diag.length === DIAGNOSTIC_ITEM_COUNT ? '✅' : '⚠️'}`,
  )
  const diagBadMcq = diag.filter(
    (it) => it.kind === 'mcq' && !it.choices?.includes(it.answer),
  ).length
  console.log(
    `  every mcq answer is among its choices: ${diagBadMcq === 0 ? '✅' : `⚠️ ${diagBadMcq} broken`}`,
  )

  console.log('\n═══ 3. evaluation (a deliberately wrong answer) ═══')
  const ev = await evaluateAnswer({
    question: 'Say "I eat an apple" in Japanese.',
    expected: '私はりんごを食べます',
    learnerAnswer: '私はりんごは食べます',
    skills: ['particles', 'sentence_order'],
  })
  console.log(`  correct: ${ev.correct}`)
  console.log(`  scores:  ${ev.skillScores.map((s) => `${s.skill} ${s.score}`).join(', ')}`)
  console.log(`  misconception: ${ev.misconception}`)
  console.log(`  feedback: ${ev.feedback}`)
  console.log(`  confidence signal: ${ev.learnerConfidenceSignal}`)
  const leaked = ['mastery_delta', 'unlock', 'xp'].filter((k) => k in ev)
  console.log(`  app-state leakage: ${leaked.length ? `⚠️ ${leaked.join(', ')}` : 'none ✅'}`)

  console.log('\n═══ 4. explain, switching strategy ═══')
  const e1 = await explain('Japanese particles は and を', 'simple explanation', [])
  console.log(`  [${e1.strategy}] ${e1.text.slice(0, 160)}…`)
  const e2 = await explain('Japanese particles は and を', 'real-world analogy', [e1.strategy])
  console.log(`  [${e2.strategy}] ${e2.text.slice(0, 160)}…`)

  console.log(`\n✅ all four prompts ok  (${Math.round((Date.now() - t0) / 1000)}s total)\n`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
