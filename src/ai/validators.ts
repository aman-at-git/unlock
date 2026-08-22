/**
 * Usability checks on model-written items, fed back to the model as rejection
 * messages by callAI. The prompt asks for these rules; this is what enforces them.
 */
import type { Mission } from '@/types'
import { splitTiles } from '@/ai/tidy'

/** A build answer must assemble from at least this many tiles to teach anything. */
const MIN_USED_TILES = 4
/** ...and offer at least this many decoys, because selection is the difficulty. */
const MIN_DECOY_TILES = 2

export type Items = { items: Mission['items'] }

/** Correctness only — an item failing this is unusable. */
export function basicItems(v: Items): string | null {
  if (!v.items?.length) return 'items was empty'
  for (const it of v.items) {
    if (!it.answer) return `item "${it.question}" has no answer`
    if (it.kind === 'mcq' && !it.choices?.includes(it.answer))
      return `mcq "${it.question}": answer "${it.answer}" is not one of the choices`
    if (it.kind === 'build' && !it.tiles?.length) return `build item "${it.question}" has no tiles`
  }
  return null
}

/**
 * Correctness plus difficulty.
 *
 * Difficulty here is SELECTION, not ordering: choosing the right 4 chunks out of 12
 * is harder than sequencing 5 you know all belong. So decoys are the rule that
 * matters, and the chunk floor stays low enough that a naturally short phrase
 * ("ramen o kudasai") isn't padded into something no one would say.
 *
 * Enforced as a retry rather than a hard failure — see generateMission.
 */
export function strictItems(v: Items): string | null {
  const basic = basicItems(v)
  if (basic) return basic

  for (const it of v.items) {
    if (it.kind !== 'build') continue
    const { used, decoys } = splitTiles(it)

    if (used.length < MIN_USED_TILES)
      return `build item "${it.question}" assembles from only ${used.length} chunks — pick a richer sentence needing at least ${MIN_USED_TILES}`
    if (decoys.length < MIN_DECOY_TILES)
      return `build item "${it.question}" has ${decoys.length} decoy tiles — add 2-3 plausible tiles that are NOT part of the answer`
  }
  return null
}
