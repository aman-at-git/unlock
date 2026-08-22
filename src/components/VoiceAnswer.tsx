import { useEffect, useRef, useState } from 'react'
import { Keyboard, Loader2, Mic, Square } from 'lucide-react'
import { startRecording, type Recorder, type Recording } from '@/lib/audio'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { MAX_ANSWER_LENGTH } from '@/lib/limits'

type Mode = 'idle' | 'recording' | 'encoding' | 'denied'

/**
 * Speak-your-answer input, with a typed fallback that is always one tap away.
 * Microphone permission on an unfamiliar laptop is the likeliest thing to fail in
 * a live demo, and the mission has to stay completable when it does.
 */
export function VoiceAnswer({
  disabled,
  onSpeak,
  onType,
}: {
  disabled: boolean
  onSpeak: (audio: Recording) => void
  onType: (text: string) => void
}) {
  const [mode, setMode] = useState<Mode>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const rec = useRef<Recorder | null>(null)

  useEffect(() => {
    if (mode !== 'recording') return
    const t = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(t)
  }, [mode])

  useEffect(() => () => rec.current?.cancel(), [])

  async function begin() {
    try {
      rec.current = await startRecording()
      setElapsed(0)
      setMode('recording')
    } catch {
      setMode('denied')
      setTyping(true)
    }
  }

  async function finish() {
    if (!rec.current) return
    setMode('encoding')
    try {
      onSpeak(await rec.current.stop())
    } catch {
      setMode('denied')
      setTyping(true)
      return
    }
    rec.current = null
    setMode('idle')
  }

  if (typing) {
    return (
      <div className="mt-4 space-y-4">
        {mode === 'denied' && (
          <Alert>
            <Mic className="size-4" />
            <AlertDescription>No microphone access — type your answer instead.</AlertDescription>
          </Alert>
        )}
        <Input
          autoFocus
          value={text}
          maxLength={MAX_ANSWER_LENGTH}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && text.trim() && onType(text.trim())}
          placeholder="Type what you would say"
          aria-label="Type what you would say"
          className="h-12"
        />
        <Button
          className="w-full"
          size="lg"
          disabled={disabled || !text.trim()}
          onClick={() => onType(text.trim())}
        >
          Submit
        </Button>
      </div>
    )
  }

  return (
    <div className="mt-4 space-y-3">
      <Button
        size="lg"
        variant={mode === 'recording' ? 'destructive' : 'default'}
        disabled={disabled || mode === 'encoding'}
        onClick={mode === 'recording' ? finish : begin}
        className="h-14 w-full gap-3 text-sm"
      >
        {mode === 'recording' ? (
          <>
            <Square className="size-4 animate-pulse fill-current" />
            Stop · {String(Math.floor(elapsed / 60)).padStart(2, '0')}:
            {String(elapsed % 60).padStart(2, '0')}
          </>
        ) : mode === 'encoding' ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Sending…
          </>
        ) : (
          <>
            <Mic className="size-4" /> Tap to speak your answer
          </>
        )}
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => setTyping(true)}
        className="text-muted-foreground w-full gap-2 text-xs"
      >
        <Keyboard className="size-3.5" /> type it instead
      </Button>
    </div>
  )
}
