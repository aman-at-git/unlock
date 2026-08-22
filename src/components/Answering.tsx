import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { MissionItem } from '@/types'
import { VoiceAnswer } from '@/components/VoiceAnswer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { MAX_ANSWER_LENGTH } from '@/lib/limits'

/**
 * Asking the learner is the only honest source of confidence. The model cannot read
 * certainty off typed text, and a self-report is one tap.
 */
const SURE = [
  { label: 'Guessing', v: 0.15 },
  { label: 'Fairly sure', v: 0.55 },
  { label: 'Certain', v: 0.95 },
]

/**
 * One input surface for every item kind: mcq, build tiles, free text, or voice.
 *
 * Render with `key={item.question}` — a new question remounts the component, which
 * is what resets the draft answer and confidence instead of an effect.
 */
export function Answering({
  item,
  disabled,
  voice,
  onSubmit,
}: {
  item: MissionItem
  disabled: boolean
  voice: boolean
  onSubmit: (
    answer: string,
    selfConfidence: number,
    audio?: { mimeType: string; data: string },
  ) => void
}) {
  const [text, setText] = useState('')
  const [built, setBuilt] = useState<string[]>([])
  const [sure, setSure] = useState(0.55)

  const confidence = (
    <div
      role="radiogroup"
      aria-label="How sure are you?"
      className="mt-6 flex flex-wrap items-center gap-2"
    >
      <span aria-hidden="true" className="text-muted-foreground/70 text-xs">
        How sure are you?
      </span>
      {SURE.map((s) => (
        <Badge key={s.label} asChild variant={sure === s.v ? 'default' : 'outline'}>
          <button
            type="button"
            role="radio"
            aria-checked={sure === s.v}
            onClick={() => setSure(s.v)}
            className="cursor-pointer font-normal"
          >
            {s.label}
          </button>
        </Badge>
      ))}
    </div>
  )

  // Roleplay is spoken regardless of what kind the model produced.
  if (voice) {
    return (
      <>
        {confidence}
        <VoiceAnswer
          disabled={disabled}
          onSpeak={(audio) => onSubmit('', sure, { mimeType: audio.mimeType, data: audio.data })}
          onType={(t) => onSubmit(t, sure)}
        />
      </>
    )
  }

  if (item.kind === 'mcq' && item.choices) {
    return (
      <>
        {confidence}
        <div className="mt-4 space-y-2">
          {item.choices.map((c, i) => (
            <Button
              key={i}
              variant="outline"
              disabled={disabled}
              onClick={() => onSubmit(c, sure)}
              className="h-auto w-full justify-start px-4 py-3 text-left text-sm font-normal whitespace-normal"
            >
              {c}
            </Button>
          ))}
        </div>
      </>
    )
  }

  if (item.kind === 'build' && item.tiles) {
    const remaining = [...item.tiles]
    for (const b of built) {
      const i = remaining.indexOf(b)
      if (i >= 0) remaining.splice(i, 1)
    }

    // Decoy tiles are what make this hard. Saying so is fair warning — a learner who
    // assumes every piece must be used is confused, not challenged.
    const answer = item.answer.toLowerCase()
    const hasDecoys = item.tiles.some((t) => t && !answer.includes(t.toLowerCase()))

    return (
      <div className="mt-6">
        <div
          aria-label="Your assembled answer"
          className="border-input min-h-14 rounded-lg border border-dashed p-2"
        >
          <div className="flex flex-wrap gap-1.5">
            {built.map((b, i) => (
              <Button
                key={i}
                size="sm"
                variant="secondary"
                onClick={() => setBuilt(built.filter((_, j) => j !== i))}
              >
                {b}
              </Button>
            ))}
            {!built.length && (
              <span className="text-muted-foreground/60 p-1 text-sm">Tap the pieces in order</span>
            )}
          </div>
        </div>

        {hasDecoys && (
          <p className="text-muted-foreground/70 mt-2 text-xs">
            Careful — not every piece belongs.
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {remaining.map((t, i) => (
            <Button key={i} size="sm" variant="outline" onClick={() => setBuilt([...built, t])}>
              {t}
            </Button>
          ))}
        </div>

        {confidence}
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={disabled || !built.length}
          onClick={() => onSubmit(built.join(' '), sure)}
        >
          {disabled ? <Loader2 className="size-4 animate-spin" /> : 'Submit'}
        </Button>
      </div>
    )
  }

  return (
    <div>
      <Input
        autoFocus
        value={text}
        maxLength={MAX_ANSWER_LENGTH}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) =>
          e.key === 'Enter' && text.trim() && !disabled && onSubmit(text.trim(), sure)
        }
        placeholder="Your answer"
        aria-label="Your answer"
        className="mt-6 h-12"
      />
      {confidence}
      <Button
        size="lg"
        className="mt-4 w-full"
        disabled={disabled || !text.trim()}
        onClick={() => onSubmit(text.trim(), sure)}
      >
        {disabled ? <Loader2 className="size-4 animate-spin" /> : 'Submit'}
      </Button>
    </div>
  )
}
