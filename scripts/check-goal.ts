/**
 * Prompt-tuning aid: shows the first-run experience (diagnostic + first mission)
 * for one goal, so a prompt change can be judged on what a new learner would see.
 *   npm run check:goal -- "I want to learn Japanese for my trip to Tokyo"
 */
import { generateWorld, generateMission, generateDiagnostic } from '@/ai/gemini'
import { DIAGNOSTIC_ITEM_COUNT } from '@/ai/prompts'
import { emptyState } from '@/engine/engine'
import { allSkills } from '@/engine/graph'

async function main(): Promise<void> {
  const goal = process.argv[2]
  if (!goal) {
    console.error('usage: npm run check:goal -- "<learner goal>"')
    process.exit(1)
  }

  const g = await generateWorld(goal)
  console.log(`\n══ ${goal}\n   subject: ${g.subject}`)

  const diag = await generateDiagnostic(
    { subject: g.subject, goal: g.goal },
    allSkills(g).slice(0, DIAGNOSTIC_ITEM_COUNT),
  )
  console.log('\n  DIAGNOSTIC (first thing a tester sees):')
  for (const it of diag.slice(0, 3)) {
    console.log(`   • ${it.question}`)
    if (it.choices) console.log(`     ${it.choices.map((c) => `[${c}]`).join(' ')}`)
  }

  const node = g.nodes.find((n) => n.level === 1)
  if (!node) throw new Error('generated world has no level-1 node')
  const m = await generateMission(node, emptyState(), 'worked example', 'challenge', {
    subject: g.subject,
    goal: g.goal,
  })
  console.log(`\n  FIRST MISSION — ${node.emoji} ${node.title}:`)
  for (const it of m.items) {
    console.log(`   • (${it.kind}) ${it.question}`)
    if (it.choices) console.log(`     ${it.choices.map((c) => `[${c}]`).join(' ')}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
