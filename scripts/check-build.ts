import { generateWorld, generateMission } from '../src/ai/gemini'
import { leaksOrder } from '../src/ai/tidy'
import { emptyState } from '../src/engine/engine'

const g = await generateWorld(process.argv[2])
const node = g.nodes.find((n) => n.level === 1)!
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
