import { cn } from '@/lib/utils'

/**
 * Segmented progress used by the mission and diagnostic screens: one thin segment
 * per question — done segments in brand colour, the current one picked out, the
 * rest neutral.
 */
export function ProgressStrip({
  total,
  current,
  label,
  className,
}: {
  total: number
  current: number
  label: string
  className?: string
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={current}
      className={cn('flex items-center gap-1.5', className)}
    >
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={cn(
            'h-0.5 flex-1 rounded-full transition-colors',
            i < current ? 'bg-brand' : i === current ? 'bg-muted-foreground' : 'bg-secondary',
          )}
        />
      ))}
    </div>
  )
}
