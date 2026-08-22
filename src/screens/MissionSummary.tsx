import { Lightbulb } from 'lucide-react'
import type { Evidence, WorldNode } from '@/types'
import { findRootCause, masteryOf, shouldProbe } from '@/engine/engine'
import { formatSkill } from '@/lib/format'
import { MasteryBar } from '@/components/MasteryBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import type { World } from '@/app/useWorld'

/** End-of-mission recap: score, per-skill movement, and the root cause if one armed. */
export function MissionSummary({
  node,
  world,
  before,
  evidences,
  onExit,
}: {
  node: WorldNode
  world: World
  before: Record<string, number>
  evidences: Evidence[]
  onExit: () => void
}) {
  const right = evidences.filter((e) => e.correct).length
  const probe = shouldProbe(node.id, world.state)
  const cause = probe && world.graph ? findRootCause(node.id, world.graph, world.state) : null

  return (
    <main className="mx-auto max-w-md px-6 py-14">
      <p className="text-muted-foreground/70 text-xs tracking-[0.2em]">MISSION COMPLETE</p>
      <h2 className="mt-2 text-2xl font-light">
        {right}/{evidences.length} landed
      </h2>

      <Card className="mt-8">
        <CardContent className="space-y-4">
          {Object.keys(before).map((s) => (
            <div key={s}>
              <MasteryBar label={s} value={masteryOf(world.state, s)} />
              <p className="text-muted-foreground/70 mt-1 text-[11px]">
                was {Math.round((before[s] ?? 0) * 100)}%
                {masteryOf(world.state, s) > (before[s] ?? 0) && (
                  <span className="text-brand ml-1">
                    +{Math.round((masteryOf(world.state, s) - (before[s] ?? 0)) * 100)}
                  </span>
                )}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {cause && (
        <Alert className="mt-6 border-amber-500/30 bg-amber-500/5">
          <Lightbulb className="size-4 text-amber-400" />
          <AlertTitle className="text-amber-400">Root cause found</AlertTitle>
          <AlertDescription>
            Your problem with {node.title} isn't {node.title}. It's{' '}
            <strong>{formatSkill(cause.skill)}</strong>, from {cause.node.title} — sitting at{' '}
            {Math.round(cause.mastery * 100)}%.
          </AlertDescription>
        </Alert>
      )}

      <Button size="lg" onClick={onExit} className="mt-8 w-full">
        Back to the map
      </Button>
    </main>
  )
}
