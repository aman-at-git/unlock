import { generateWorld, generateMission, generateDiagnostic } from '../src/ai/gemini'
import { emptyState } from '../src/engine/engine'
import { allSkills } from '../src/engine/graph'

const goal = process.argv[2]
const g = await generateWorld(goal)
console.log(`\n══ ${goal}\n   subject: ${g.subject}`)

const diag = await generateDiagnostic(
  { subject: g.subject, goal: g.goal },
  allSkills(g).slice(0, 6),
)
console.log('\n  DIAGNOSTIC (first thing a tester sees):')
for (const it of diag.slice(0, 3)) {
  console.log(`   • ${it.question}`)
  if (it.choices) console.log(`     ${it.choices.map((c) => `[${c}]`).join(' ')}`)
}

const node = g.nodes.find((n) => n.level === 1)!
const m = await generateMission(node, emptyState(), 'worked example', 'challenge', {
  subject: g.subject,
  goal: g.goal,
})
console.log(`\n  FIRST MISSION — ${node.emoji} ${node.title}:`)
for (const it of m.items) {
  console.log(`   • (${it.kind}) ${it.question}`)
  if (it.choices) console.log(`     ${it.choices.map((c) => `[${c}]`).join(' ')}`)
}
