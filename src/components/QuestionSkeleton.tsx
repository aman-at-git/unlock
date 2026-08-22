import { Loader2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

/** Placeholder while Gemini writes a question screen, with a status line for waits. */
export function QuestionSkeleton({ message }: { message: string }) {
  return (
    <div className="space-y-6">
      <Skeleton className="h-3 w-36" />
      <Skeleton className="h-1 w-full" />
      <div className="space-y-3 pt-4">
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-6 w-2/3" />
      </div>
      <div className="space-y-2 pt-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
      <p className="text-muted-foreground flex items-center gap-2 pt-2 text-xs" role="status">
        <Loader2 className="size-3 animate-spin" /> {message}
      </p>
    </div>
  )
}
