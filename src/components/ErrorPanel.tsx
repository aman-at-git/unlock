import { TriangleAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

/** A failed screen's dead-end state: what went wrong, and one way back out. */
export function ErrorPanel({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string
  message: string
  actionLabel: string
  onAction: () => void
}) {
  return (
    <>
      <Alert variant="destructive">
        <TriangleAlert className="size-4" />
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription className="break-words">{message}</AlertDescription>
      </Alert>
      <Button variant="outline" onClick={onAction} className="mt-6 w-full">
        {actionLabel}
      </Button>
    </>
  )
}
