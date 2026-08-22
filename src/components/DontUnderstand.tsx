import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { STRATEGIES } from '@/types'
import { explain } from '@/ai/gemini'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

/** Each press switches strategy rather than repeating the last explanation. */
export function DontUnderstand({ concept }: { concept: string }) {
  const [tried, setTried] = useState<string[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)

  async function again() {
    setLoading(true)
    const strategy = STRATEGIES[tried.length % STRATEGIES.length] ?? 'simple explanation'
    try {
      const e = await explain(concept, strategy, tried)
      setText(e.text)
      setTried([...tried, e.strategy || strategy])
    } catch {
      // The learner asked for help and must not be left hanging on a failed call.
      setText('That didn’t come through — tap again and I’ll take another run at it.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="border-border/60 mt-10 border-t pt-4">
      <Button
        variant="link"
        size="sm"
        onClick={again}
        disabled={loading}
        className="text-muted-foreground -ml-2"
      >
        {loading ? (
          <>
            <Loader2 className="size-3.5 animate-spin" /> Trying another way…
          </>
        ) : tried.length ? (
          'Still lost — explain differently'
        ) : (
          "I don't understand"
        )}
      </Button>

      {text && (
        <Card role="status" aria-live="polite" className="bg-card/50 mt-2">
          <CardContent className="space-y-2">
            <p className="text-muted-foreground/70 text-xs tracking-wider">
              {tried[tried.length - 1]?.toUpperCase()}
            </p>
            <p className="text-foreground/85 text-sm leading-relaxed">{text}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
