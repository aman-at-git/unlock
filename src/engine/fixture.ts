import type { Graph } from '../types'

/**
 * A hand-written Japanese world.
 *
 * Two jobs: it lets the engine be developed and exercised before the Gemini layer
 * exists, and it is the fallback if world generation fails during the demo. It
 * satisfies validateGraph() — keep it that way.
 */
export const FIXTURE_GRAPH: Graph = {
  goal: 'Learn Japanese for my trip to Tokyo',
  subject: 'Japanese',
  nodes: [
    // level 0 — the starting area
    {
      id: 'survival_words',
      title: 'Word Market',
      emoji: '🍱',
      blurb: 'The handful of words you cannot travel without.',
      level: 0,
      prereqs: [],
      skills: ['vocabulary'],
    },

    // level 1
    {
      id: 'greetings',
      title: 'Greeting Gate',
      emoji: '🙇',
      blurb: 'Hello, thank you, excuse me — and when to bow.',
      level: 1,
      prereqs: ['survival_words'],
      skills: ['vocabulary', 'politeness'],
    },
    {
      id: 'numbers',
      title: 'Number Yard',
      emoji: '🔢',
      blurb: 'Counting, prices and platform numbers.',
      level: 1,
      prereqs: ['survival_words'],
      skills: ['vocabulary'],
    },
    {
      id: 'hiragana',
      title: 'Hiragana Hill',
      emoji: '✍️',
      blurb: 'The first alphabet, one stroke at a time.',
      level: 1,
      prereqs: ['survival_words'],
      skills: ['hiragana'],
    },
    {
      id: 'particles',
      title: 'Particle Alley',
      emoji: '🧩',
      blurb: 'The little words that decide who did what.',
      level: 1,
      prereqs: ['survival_words'],
      skills: ['particles'],
    },

    // level 2
    {
      id: 'sentence_building',
      title: 'Sentence Street',
      emoji: '🏗️',
      blurb: 'Putting words in the order Japanese expects.',
      level: 2,
      prereqs: ['particles', 'greetings'],
      skills: ['sentence_order', 'particles'],
    },
    {
      id: 'reading_signs',
      title: 'Sign District',
      emoji: '🚸',
      blurb: 'Reading what the station is trying to tell you.',
      level: 2,
      prereqs: ['hiragana'],
      skills: ['hiragana', 'reading_signs'],
    },
    {
      id: 'polite_requests',
      title: 'Request Row',
      emoji: '🙏',
      blurb: 'Asking for things without sounding rude.',
      level: 2,
      prereqs: ['greetings', 'particles'],
      skills: ['politeness', 'sentence_order'],
    },
    {
      id: 'listening_basics',
      title: 'Echo Station',
      emoji: '👂',
      blurb: 'Catching real Japanese at real speed.',
      level: 2,
      prereqs: ['greetings', 'numbers'],
      skills: ['listening', 'vocabulary'],
    },
    {
      id: 'shopping',
      title: 'Shopping Arcade',
      emoji: '🛍️',
      blurb: 'Prices, sizes and paying at the register.',
      level: 2,
      prereqs: ['numbers', 'greetings'],
      skills: ['vocabulary', 'politeness'],
    },

    // level 3 — the real-world scenarios
    {
      id: 'restaurant',
      title: 'Ramen Quarter',
      emoji: '🍜',
      blurb: 'Ordering, asking for a table, and the check.',
      level: 3,
      prereqs: ['polite_requests', 'shopping'],
      skills: ['speaking', 'politeness', 'vocabulary'],
    },
    {
      id: 'train_station',
      title: 'Train Terminus',
      emoji: '🚆',
      blurb: 'Tickets, platforms and announcements.',
      level: 3,
      prereqs: ['reading_signs', 'listening_basics'],
      skills: ['reading_signs', 'listening', 'speaking'],
    },
    {
      id: 'directions',
      title: 'Crossing Compass',
      emoji: '🗺️',
      blurb: 'Asking the way, and understanding the answer.',
      level: 3,
      prereqs: ['sentence_building', 'listening_basics'],
      skills: ['speaking', 'sentence_order', 'listening'],
    },
    {
      id: 'hotel',
      title: 'Hotel Landing',
      emoji: '🏨',
      blurb: 'Checking in, and asking for what you need.',
      level: 3,
      prereqs: ['polite_requests', 'sentence_building'],
      skills: ['politeness', 'speaking', 'listening'],
    },
  ],
}
