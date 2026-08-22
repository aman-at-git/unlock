/**
 * Regenerates the landing page's world previews: one compact map per goal, ready to
 * be transcribed into src/screens/landing-data.ts if the world prompt changes.
 *   npm run gen:worlds -- "goal one" "goal two" …
 */
import { generateWorld } from '@/ai/gemini'

async function main(): Promise<void> {
  const goals = process.argv.slice(2)
  if (!goals.length) {
    console.error('usage: npm run gen:worlds -- "<goal>" ["<goal>" …]')
    process.exit(1)
  }

  for (const goal of goals) {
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
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
