import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatSkill } from '@/lib/format'

const pct = (n: number) => `${Math.round(n * 100)}%`

/**
 * Two values on one track: measured mastery, and the learner's own confidence
 * behind it. shadcn's Progress carries a single value, so this stays bespoke —
 * the second bar is the whole point of the component.
 */
export function MasteryBar({
  label,
  value,
  compare,
  warn,
  className,
}: {
  label: string
  value: number
  compare?: number
  warn?: boolean
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between text-sm">
        <span className="flex items-center gap-1.5 text-foreground/80">
          {formatSkill(label)}
          {warn && (
            <AlertTriangle
              className="size-3.5 text-amber-400"
              aria-label="More confident than accurate"
            />
          )}
        </span>
        <span className="text-muted-foreground tabular-nums">{pct(value)}</span>
      </div>

      <div
        role="progressbar"
        aria-label={`${formatSkill(label)} mastery`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        className="bg-secondary relative h-1.5 overflow-hidden rounded-full"
      >
        {compare !== undefined && (
          <div
            className="bg-muted-foreground/50 absolute inset-y-0 left-0 rounded-full"
            style={{ width: pct(compare) }}
          />
        )}
        <div
          className="bg-brand absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out"
          style={{ width: pct(value) }}
        />
      </div>
    </div>
  )
}
