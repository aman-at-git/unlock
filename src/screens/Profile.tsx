import { useMemo } from 'react'
import { ArrowLeft, TriangleAlert } from 'lucide-react'
import type { Graph, LearnerState } from '@/types'
import { allSkills } from '@/engine/graph'
import { masteryOf, overconfidentSkills } from '@/engine/engine'
import { formatSkill } from '@/lib/format'
import { MasteryBar } from '@/components/MasteryBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'

export function Profile({
  graph,
  state,
  onBack,
  onReset,
}: {
  graph: Graph
  state: LearnerState
  onBack: () => void
  onReset: () => void
}) {
  const skills = useMemo(() => allSkills(graph), [graph])
  const over = useMemo(() => overconfidentSkills(state), [state])
  const strategies = useMemo(
    () => Object.entries(state.strategyScores).sort((a, b) => b[1] - a[1]),
    [state.strategyScores],
  )

  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground -ml-2">
        <ArrowLeft className="size-4" /> map
      </Button>

      <h1 className="mt-6 text-xl font-light">What we know about you</h1>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-muted-foreground/70 text-xs tracking-[0.18em]">
            KNOWLEDGE
            <span className="text-muted-foreground/40"> · grey bar is your own confidence</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {skills.map((s) => (
            <MasteryBar
              key={s}
              label={s}
              value={masteryOf(state, s)}
              compare={state.confidence[s]}
              warn={over.includes(s)}
            />
          ))}
        </CardContent>
      </Card>

      {over.length > 0 && (
        <Alert className="border-amber-500/30 bg-amber-500/5 mt-6">
          <TriangleAlert className="size-4 text-amber-400" />
          <AlertTitle className="text-amber-400">Overconfident</AlertTitle>
          <AlertDescription>
            You're surer of <strong>{over.map(formatSkill).join(', ')}</strong> than your answers
            are. That's the gap worth closing first.
          </AlertDescription>
        </Alert>
      )}

      {strategies.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-muted-foreground/70 text-xs tracking-[0.18em]">
              HOW YOU LEARN BEST
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {strategies.map(([name, score]) => (
              <div key={name} className="flex justify-between text-sm">
                <span className="text-foreground/80">{name}</span>
                <span className={score >= 0 ? 'text-brand' : 'text-muted-foreground/60'}>
                  {score >= 0 ? '+' : ''}
                  {score}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Separator className="mt-10" />
      <Button
        variant="link"
        size="sm"
        onClick={onReset}
        className="text-muted-foreground/50 mt-2 -ml-2 text-xs"
      >
        reset everything
      </Button>
    </main>
  )
}
