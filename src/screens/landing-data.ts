/**
 * Content for the marketing page, kept out of the component so the JSX stays
 * readable.
 *
 * Every world below is real output from the generator, captured from a run — not
 * mockups. If a judge types one of these goals in, they get something like this.
 * Regenerate with `npx tsx scripts/gen-worlds.ts` if the prompt changes.
 */

export type MiniMapRow = { emoji: string; label: string }[]

export const WORLDS: { goal: string; subject: string; rows: MiniMapRow[] }[] = [
  {
    goal: 'I get nervous presenting at work and want to speak with confidence',
    subject: 'PUBLIC SPEAKING',
    rows: [
      [{ emoji: '🧘', label: 'Calm Center' }],
      [
        { emoji: '🌬️', label: 'Steady Breath' },
        { emoji: '🎯', label: 'Clear Intent' },
      ],
      [
        { emoji: '👁️', label: 'Eye Contact' },
        { emoji: '🏗️', label: 'Structured Flow' },
      ],
      [
        { emoji: '🙏', label: 'Q&A Grace' },
        { emoji: '✨', label: 'Room Presence' },
      ],
    ],
  },
  {
    goal: 'I want to stop being scared of my own money and actually manage it',
    subject: 'PERSONAL FINANCE',
    rows: [
      [{ emoji: '🌱', label: 'Mindful Spending' }],
      [
        { emoji: '🔍', label: 'Expense Audit' },
        { emoji: '🛡️', label: 'Safety Net' },
      ],
      [
        { emoji: '🧹', label: 'Debt Cleansing' },
        { emoji: '⚙️', label: 'Auto Pilot' },
      ],
      [
        { emoji: '📈', label: 'Growth Engine' },
        { emoji: '🧠', label: 'Wealth Mindset' },
      ],
    ],
  },
  {
    goal: 'I want to take better photos instead of leaving my camera on auto',
    subject: 'DIGITAL PHOTOGRAPHY',
    rows: [
      [{ emoji: '📸', label: 'Beyond Auto Mode' }],
      [
        { emoji: '📐', label: 'Exposure Basics' },
        { emoji: '⭕', label: 'Aperture Control' },
      ],
      [
        { emoji: '✨', label: 'Bokeh Portraits' },
        { emoji: '🏎️', label: 'Panning Action' },
      ],
      [
        { emoji: '🌅', label: 'Golden Hour' },
        { emoji: '🌌', label: 'Long Exposure' },
      ],
    ],
  },
  {
    goal: 'I need to understand calculus for my engineering exam',
    subject: 'CALCULUS FOR ENGINEERING',
    rows: [
      [{ emoji: '📐', label: 'Algebraic Base' }],
      [
        { emoji: '📏', label: 'Limit Horizon' },
        { emoji: '📉', label: 'Slope Peak' },
      ],
      [
        { emoji: '⛓️', label: 'Nested Chain' },
        { emoji: '🌊', label: 'Accumulation Basin' },
      ],
      [
        { emoji: '🌉', label: 'Bridge Gate' },
        { emoji: '⏳', label: 'Dynamic Flux' },
      ],
    ],
  },
  {
    goal: "I want to play guitar at my friend's wedding",
    subject: 'ACOUSTIC GUITAR PERFORMANCE',
    rows: [
      [{ emoji: '🎸', label: 'Strumming Grounds' }],
      [
        { emoji: '🎼', label: 'Open Chord Haven' },
        { emoji: '💍', label: 'Ceremony Setlist' },
      ],
      [
        { emoji: '🏔️', label: 'Barre Chord Peak' },
        { emoji: '🎤', label: 'Stage Presence' },
      ],
      [
        { emoji: '🔄', label: 'Dress Rehearsal' },
        { emoji: '✨', label: 'Ceremony Spotlight' },
      ],
    ],
  },
  {
    goal: 'I want to pass a system design interview',
    subject: 'SYSTEM DESIGN FOR INTERVIEWS',
    rows: [
      [{ emoji: '🏗️', label: 'Scalability Foundations' }],
      [
        { emoji: '⚖️', label: 'Load Balancing' },
        { emoji: '💾', label: 'Caching Strategies' },
      ],
      [
        { emoji: '🔄', label: 'Database Replication' },
        { emoji: '🔌', label: 'API Design' },
      ],
      [
        { emoji: '🚦', label: 'Rate Limiting' },
        { emoji: '🌍', label: 'Geo Replication' },
      ],
    ],
  },
]

export const TOKYO: MiniMapRow[] = [
  [{ emoji: '✈️', label: 'Airport Arrival' }],
  [
    { emoji: '🚆', label: 'Train Navigation' },
    { emoji: '🏪', label: 'Convenience Store' },
  ],
  [
    { emoji: '🍜', label: 'Restaurant Ordering' },
    { emoji: '🗺️', label: 'Asking Directions' },
  ],
  [
    { emoji: '🚕', label: 'Taxi Travel' },
    { emoji: '⛩️', label: 'Temple Etiquette' },
  ],
]

export const ANIME: MiniMapRow[] = [
  [{ emoji: '📺', label: 'Anime Gateway' }],
  [
    { emoji: '✍️', label: 'Script Foundations' },
    { emoji: '🎭', label: 'Trope Territory' },
  ],
  [
    { emoji: '⚔️', label: 'Battle Cry' },
    { emoji: '🎯', label: 'Particle Path' },
  ],
  [
    { emoji: '🎧', label: 'Dialogue Peak' },
    { emoji: '📝', label: 'Subtitle Station' },
  ],
]

export const STEPS = [
  {
    n: '01',
    t: 'Say why you’re learning',
    d: 'Not the subject — the reason. It changes what the world is made of.',
  },
  {
    n: '02',
    t: 'The world gets generated',
    d: 'Concepts, prerequisites and thresholds, wired into a graph built for that goal.',
  },
  {
    n: '03',
    t: 'Prove what you know',
    d: 'A short adaptive check skips what you’ve got and digs into what you haven’t.',
  },
  {
    n: '04',
    t: 'Territory opens up',
    d: 'Mastery is measured, not claimed. Cross the threshold and the fog clears.',
  },
]

export const FEATURES = [
  {
    t: 'It finds the real blocker',
    d: 'Miss the same thing twice and it walks back up the prerequisite chain. “Your problem with polite requests isn’t politeness — it’s particles, sitting at 41%.”',
  },
  {
    t: 'It tracks doubt separately',
    d: 'Knowing and feeling sure are different numbers. When confidence runs ahead of accuracy, that gap gets flagged first.',
  },
  {
    t: 'It changes tack when you’re lost',
    d: '“I don’t understand” never repeats itself. Technical, then analogy, then visual, then Socratic — and it remembers which one landed.',
  },
  {
    t: 'The app owns the truth',
    d: 'Mastery, prerequisites and unlocks are computed in code, not held in a chat context. The model supplies evidence; it never decides your progress.',
  },
]
