import { ArrowRight } from 'lucide-react'
import { Logo, Wordmark } from '@/components/Logo'
import { MiniMap } from '@/components/MiniMap'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

/**
 * Every world below is real output from the generator, captured from a run — not
 * mockups. If a judge types one of these goals in, they get something like this.
 * Regenerate with `npx tsx scripts/gen-worlds.ts` if the prompt changes.
 */
const WORLDS = [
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

const TOKYO = [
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

const ANIME = [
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

const STEPS = [
  { n: '01', t: 'Say why you’re learning', d: 'Not the subject — the reason. It changes what the world is made of.' },
  { n: '02', t: 'The world gets generated', d: 'Concepts, prerequisites and thresholds, wired into a graph built for that goal.' },
  { n: '03', t: 'Prove what you know', d: 'A short adaptive check skips what you’ve got and digs into what you haven’t.' },
  { n: '04', t: 'Territory opens up', d: 'Mastery is measured, not claimed. Cross the threshold and the fog clears.' },
]

const FEATURES = [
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

export function Landing({
  onGoogle,
  onGuest,
  error,
}: {
  onGoogle: () => void
  onGuest: () => void
  error: string | null
}) {
  return (
    <div className="min-h-full">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Wordmark />
        <Button variant="outline" size="sm" onClick={onGoogle} className="rounded-full">
          Sign in
        </Button>
      </nav>

      {/* hero */}
      <section className="mx-auto max-w-3xl px-6 pt-16 pb-20 text-center">
        <p className="text-brand text-xs tracking-[0.25em]">A LEARNING ENGINE, NOT A COURSE</p>
        <h1 className="mt-6 text-4xl leading-[1.15] font-light sm:text-6xl">
          Your knowledge is
          <br />
          the progression system.
        </h1>
        <p className="text-muted-foreground mx-auto mt-6 max-w-xl text-base leading-relaxed">
          A course is written once and handed to everyone. UNLOCK generates the map, the
          prerequisites and the proof for one specific learner — then opens it only as fast as
          they can show they're ready.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" onClick={onGuest} className="w-full sm:w-auto">
            Build my world <ArrowRight className="size-4" />
          </Button>
          <Button variant="outline" size="lg" onClick={onGoogle} className="w-full sm:w-auto">
            <GoogleGlyph /> Continue with Google
          </Button>
        </div>

        {error && (
          <Alert className="mx-auto mt-6 max-w-md text-left">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <p className="text-muted-foreground/70 mt-4 text-xs">No account needed to try it.</p>
      </section>

      {/* breadth — this is what earns the word "engine" */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="text-center">
          <h2 className="text-2xl font-light sm:text-3xl">
            The engine doesn't know what it's teaching.
          </h2>
          <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-sm leading-relaxed">
            There is no course catalogue and no subject list. Each of these worlds — the
            concepts, the order, what gates what — was generated from a single sentence about
            what someone wanted and why.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORLDS.map((w) => (
            <MiniMap key={w.subject} subject={w.subject} goal={w.goal} rows={w.rows} />
          ))}
        </div>

        {/* The detail a viewer would otherwise scroll past. */}
        <p className="text-muted-foreground mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed">
          Look at the public speaking world. It starts at{' '}
          <span className="text-foreground/85">Calm Center</span> — not slide design, not
          structure — because the goal said <em>“I get nervous.”</em> The reason didn't just pick
          the topics. It decided what everything else is gated behind.
        </p>
      </section>

      {/* depth — the subtler claim, now that "engine" is established */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="text-center">
          <h2 className="text-2xl font-light sm:text-3xl">And it goes deeper than the subject.</h2>
          <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-sm leading-relaxed">
            Two people learning the <em>same</em> thing for different reasons don't get the same
            world either. Both of these are Japanese. They share nothing.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <MiniMap
            subject="JAPANESE FOR TRAVEL"
            goal="I want to learn Japanese for my trip to Tokyo"
            rows={TOKYO}
          />
          <MiniMap
            subject="JAPANESE FOR ANIME FANS"
            goal="I want to learn Japanese because I watch anime"
            rows={ANIME}
          />
        </div>
      </section>

      {/* how it works */}
      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-center text-2xl font-light">How it works</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.n}>
              <p className="text-brand/80 text-xs tracking-[0.2em]">{s.n}</p>
              <h3 className="text-foreground/90 mt-3 text-sm font-medium">{s.t}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* features */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <Card key={f.t} className="bg-card/40">
              <CardContent>
                <h3 className="text-sm font-medium">{f.t}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{f.d}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* closing */}
      <section className="mx-auto max-w-2xl px-6 py-20 text-center">
        <Logo size={40} className="text-foreground/80 mx-auto" />
        <p className="mt-8 text-2xl leading-snug font-light">
          Don’t follow a curriculum.
          <br />
          Unlock your own.
        </p>
        <Button size="lg" onClick={onGuest} className="mt-8 px-8">
          Start now <ArrowRight className="size-4" />
        </Button>
      </section>

      <footer className="border-border/60 text-muted-foreground/50 mx-auto flex max-w-6xl items-center justify-between border-t px-6 py-8 text-xs">
        <Wordmark className="text-muted-foreground/50" />
        <span>Built with Gemini</span>
      </footer>
    </div>
  )
}

const GoogleGlyph = () => (
  <svg width="15" height="15" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.1z" />
    <path fill="#34A853" d="M24 46c6 0 11-2 14.6-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.7-3.9-12.4-9.1H4.3v5.7C7.9 41.1 15.4 46 24 46z" />
    <path fill="#FBBC05" d="M11.6 28.1c-.4-1.3-.7-2.7-.7-4.1s.3-2.8.7-4.1v-5.7H4.3C2.8 17.1 2 20.4 2 24s.8 6.9 2.3 9.8l7.3-5.7z" />
    <path fill="#EA4335" d="M24 10.8c3.3 0 6.2 1.1 8.5 3.3l6.3-6.3C35 4.1 30 2 24 2 15.4 2 7.9 6.9 4.3 14.2l7.3 5.7c1.7-5.2 6.6-9.1 12.4-9.1z" />
  </svg>
)
