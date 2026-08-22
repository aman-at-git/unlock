import { generateWorld } from '../src/ai/gemini'

const GOALS = process.argv.slice(2)
for (const goal of GOALS) {
  try {
    const g = await generateWorld(goal)
    console.log(`\n=== ${goal}`)
    console.log(`SUBJECT: ${g.subject}`)
    for (let l = 0; l <= 3; l++) {
      const row = g.nodes.filter((n) => n.level === l)
      console.log(`L${l}|` + row.map((n) => `${n.emoji} ${n.title}`).join('|'))
    }
  } catch (e) {
    console.log(`\n=== ${goal}\nFAILED: ${String(e).slice(0, 140)}`)
  }
}
