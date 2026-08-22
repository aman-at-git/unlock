/**
 * Prompt-tuning aid: generates one build mission for a goal and reports whether any
 * item leaks its own tile order.
 *   npm run check:build -- "I want to learn Japanese for my trip to Tokyo"
 */
import { generateWorld, generateMission } from '@/ai/gemini'
import { leaksOrder } from '@/ai/tidy'
import { emptyState } from '@/engine/engine'

async function main(): Promise<void> {
  const goal = process.argv[2]
  if (!goal) {
    console.error('usage: npm run check:build -- "<learner goal>"')
    process.exit(1)
  }

  const g = await generateWorld(goal)
  const node = g.nodes.find((n) => n.level === 1)
  if (!node) throw new Error('generated world has no level-1 node')
  const m = await generateMission(node, emptyState(), 'worked example', 'build', {
    subject: g.subject,
    goal: g.goal,
  })
  console.log(`\n${g.subject} — ${node.emoji} ${node.title}\n`)
  let leaks = 0
  for (const it of m.items) {
    const bad = leaksOrder(it)
    if (bad) leaks++
    console.log(`  ${bad ? '⚠️ LEAKS' : '✅ clean'}  ${it.question}`)
    console.log(`     tiles:  ${(it.tiles ?? []).join('  |  ')}`)
    console.log(`     answer: ${it.answer}`)
    console.log(`     ${(it.tiles ?? []).length} tiles\n`)
  }
  console.log(leaks === 0 ? '✅ no item gives away its own order\n' : `⚠️ ${leaks} leaking\n`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
