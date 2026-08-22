import type { Mission } from '@/types'

type Item = Mission['items'][number]

/**
 * The model keeps prefixing questions with the strategy it was told to use
 * ("Example 1:", "Analogy:"). Asking it not to helps but doesn't hold.
 */
const LABEL = /^\s*(example|question|item|analogy|scenario|task|prompt|q)\s*\d*\s*[:.\-–—]\s*/i

const TERMINAL = /[.!?。！？]+$/

/**
 * Removes the giveaway from sentence-assembly tiles.
 *
 * A capitalised tile is obviously the first one and a tile ending in a full stop is
 * obviously the last, so a three-tile question solves itself by punctuation alone —
 * no knowledge of the subject required. Stripping terminal punctuation from every
 * tile and lower-casing whichever tile opens the sentence removes both tells.
 *
 * Done in code rather than by prompt because the model complies only sometimes, and
 * an item that leaks its own answer is worse than no item at all.
 */
export function deTell(item: Item): Item {
  if (item.kind !== 'build' || !item.tiles?.length) return item

  const answer = item.answer.trim().replace(TERMINAL, '')
  let tiles = item.tiles.map((t) => t.trim().replace(TERMINAL, ''))

  // Whichever tile the answer starts with is the one wearing the capital letter.
  const opener = tiles.find((t) => t && answer.toLowerCase().startsWith(t.toLowerCase()))
  if (opener && opener.charAt(0) !== opener.charAt(0).toLowerCase()) {
    // "I pay eight hundred dollars" must not become "i pay" — the English pronoun is
    // always capitalised, and leaving it wrong looks careless. Uniformly capitalising
    // every tile hides the opener just as well as lowering it.
    if (/^I\b/.test(opener)) {
      return {
        ...item,
        tiles: tiles.map((t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t)),
        answer,
      }
    }

    const lowered = opener.charAt(0).toLowerCase() + opener.slice(1)
    tiles = tiles.map((t) => (t === opener ? lowered : t))
    return { ...item, tiles, answer: lowered + answer.slice(opener.length) }
  }

  return { ...item, tiles, answer }
}

export function tidy(items: Mission['items']): Mission['items'] {
  return items.map((it) => deTell({ ...it, question: it.question.replace(LABEL, '').trim() }))
}

/**
 * Partitions a build item's tiles into the ones that compose the answer and the
 * decoys that must be left unused. Decoys are what make assembly hard, so the
 * validators, the tests and the UI all reason in these terms.
 */
export function splitTiles(item: Item): { used: string[]; decoys: string[] } {
  const answer = item.answer.toLowerCase()
  const tiles = item.tiles ?? []
  const used = tiles.filter((t) => t && answer.includes(t.toLowerCase()))
  const decoys = tiles.filter((t) => !t || !answer.includes(t.toLowerCase()))
  return { used, decoys }
}

/** True when the tiles betray their own order. Used by the tests. */
export function leaksOrder(item: Item): boolean {
  if (item.kind !== 'build' || !item.tiles?.length) return false
  const capitalised = item.tiles.filter((t) => t && t.charAt(0) !== t.charAt(0).toLowerCase())
  const punctuated = item.tiles.filter((t) => TERMINAL.test(t))
  // Exactly one capitalised tile points at the start; any terminal punctuation
  // points at the end.
  return capitalised.length === 1 || punctuated.length > 0
}
