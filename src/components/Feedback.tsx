import { CircleCheck, TriangleAlert } from 'lucide-react'
import type { Evidence } from '@/types'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'

/**
 * The graded verdict on one answer. Appears asynchronously, so the alert is a live
 * region — screen readers announce the result without focus having to move.
 */
export function Feedback({
  evidence,
  onNext,
  nextLabel = 'Next',
}: {
  evidence: Evidence
  onNext: () => void
  nextLabel?: string
}) {
  return (
    <div className="mt-6">
      <Alert
        role="status"
        aria-live="polite"
        className={
          evidence.correct ? 'border-brand/30 bg-brand/5' : 'border-amber-500/30 bg-amber-500/5'
        }
      >
        {evidence.correct ? (
          <CircleCheck className="text-brand size-4" />
        ) : (
          <TriangleAlert className="size-4 text-amber-400" />
        )}
        <AlertDescription className="text-foreground/85">
          {evidence.feedback}
          {evidence.misconception && (
            <span className="text-muted-foreground mt-2 block text-xs">
              Pattern spotted: <span className="text-foreground/70">{evidence.misconception}</span>
            </span>
          )}
        </AlertDescription>
      </Alert>
      <Button size="lg" onClick={onNext} className="mt-4 w-full">
        {nextLabel}
      </Button>
    </div>
  )
}
