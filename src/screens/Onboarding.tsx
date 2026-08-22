import { useState } from 'react'
import { ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { MAX_GOAL_LENGTH } from '@/lib/limits'

/**
 * Short label to scan, full sentence to submit.
 *
 * The first three are answerable by anyone in English — someone trying the app cold
 * can actually attempt the questions instead of stalling on vocabulary they don't
 * have. Japanese is last on purpose: it's the best demo of voice and multimodal
 * grading, but a poor first thing to hand a stranger.
 */
const EXAMPLES: { label: string; goal: string }[] = [
  {
    label: '🎤 Public speaking',
    goal: 'I get nervous presenting at work and want to speak with confidence',
  },
  {
    label: '💸 Personal finance',
    goal: 'I want to stop being scared of my own money and actually manage it',
  },
  {
    label: '📷 Photography',
    goal: 'I want to take better photos with the camera I already have instead of leaving it on auto',
  },
  {
    label: '🗺️ Japanese for Tokyo',
    goal: 'I want to learn Japanese for my trip to Tokyo',
  },
]

export function Onboarding({
  onStart,
  onDemo,
  busy,
}: {
  onStart: (goal: string) => void
  onDemo: () => void
  busy: string | null
}) {
  const [goal, setGoal] = useState('')

  return (
    <main className="mx-auto flex min-h-full max-w-xl flex-col justify-center px-6 py-20">
      <h1 className="text-3xl leading-snug font-light">
        What do you want to learn,
        <br />
        and what for?
      </h1>
      <p className="text-muted-foreground mt-3 text-sm">
        Say the reason, not just the topic. It decides what you start with, and what everything else
        is gated behind.
      </p>

      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (goal.trim() && !busy) onStart(goal.trim())
        }}
      >
        <Input
          autoFocus
          value={goal}
          maxLength={MAX_GOAL_LENGTH}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="I want to learn…"
          aria-label="What do you want to learn, and what for?"
          disabled={!!busy}
          className="h-12 text-base"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <Badge asChild key={e.label} variant="outline">
              <button
                type="button"
                title={e.goal}
                disabled={!!busy}
                onClick={() => setGoal(e.goal)}
                className="text-muted-foreground hover:border-ring hover:text-foreground cursor-pointer gap-1 py-1 font-normal transition"
              >
                {e.label}
              </button>
            </Badge>
          ))}
        </div>

        <Button type="submit" size="lg" disabled={!goal.trim() || !!busy} className="mt-6 w-full">
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" /> {busy}
            </>
          ) : (
            <>
              Build my world <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      {/* Jumps straight to the mid-journey state the stage run needs. */}
      <Button
        variant="link"
        size="sm"
        onClick={onDemo}
        className="text-muted-foreground/60 mt-8 self-start text-xs"
      >
        load demo state
      </Button>
    </main>
  )
}
