import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { Lock } from 'lucide-react'
import type { Graph, LearnerState, Visibility, WorldNode } from '@/types'
import { lockReasons, nodeMastery, visibilityMap } from '@/engine/engine'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const CARD_W = 172
const CARD_H = 96
const GAP_X = 20
const LANE_H = 156

/**
 * Deliberately boring layout: nodes already carry a level, so position is
 * arithmetic. No graph library, no force simulation, nothing to go wrong on stage.
 */
function layout(graph: Graph) {
  const levels = [...new Set(graph.nodes.map((n) => n.level))].sort((a, b) => a - b)
  const rows = levels.map((l) => graph.nodes.filter((n) => n.level === l))
  const widest = Math.max(...rows.map((r) => r.length))
  const boardW = widest * (CARD_W + GAP_X)

  const pos: Record<string, { x: number; y: number }> = {}
  rows.forEach((row, li) => {
    const rowW = row.length * (CARD_W + GAP_X)
    const offset = (boardW - rowW) / 2
    row.forEach((n, i) => {
      pos[n.id] = { x: offset + i * (CARD_W + GAP_X) + GAP_X / 2, y: li * LANE_H }
    })
  })

  return { pos, boardW, boardH: rows.length * LANE_H }
}

export function WorldMap({
  graph,
  state,
  onOpen,
  onProfile,
}: {
  graph: Graph
  state: LearnerState
  onOpen: (node: WorldNode) => void
  onProfile: () => void
}) {
  const vis = useMemo(() => visibilityMap(graph, state), [graph, state])
  const { pos, boardW, boardH } = useMemo(() => layout(graph), [graph])
  const open = graph.nodes.filter((n) => vis[n.id] === 'UNLOCKED').length

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-muted-foreground/70 text-xs tracking-[0.2em]">YOUR WORLD</p>
          <h1 className="mt-1 text-xl font-light">{graph.goal}</h1>
        </div>
        <Button variant="outline" size="sm" onClick={onProfile} className="rounded-full">
          {open}/{graph.nodes.length} discovered
        </Button>
      </header>

      <div className="overflow-auto pb-6">
        <div className="relative mx-auto" style={{ width: boardW, height: boardH }}>
          {/* edges sit behind the cards */}
          <svg className="pointer-events-none absolute inset-0" width={boardW} height={boardH}>
            {graph.nodes.flatMap((n) =>
              n.prereqs.map((pid) => {
                if (vis[n.id] === 'HIDDEN' || vis[pid] === 'HIDDEN') return null
                const a = pos[pid]
                const b = pos[n.id]
                if (!a || !b) return null
                return (
                  <line
                    key={`${pid}-${n.id}`}
                    x1={a.x + CARD_W / 2}
                    y1={a.y + CARD_H}
                    x2={b.x + CARD_W / 2}
                    y2={b.y}
                    className={vis[n.id] === 'UNLOCKED' ? 'stroke-brand/50' : 'stroke-border'}
                    strokeWidth={1.5}
                  />
                )
              }),
            )}
          </svg>

          {graph.nodes.map((n) => {
            const v = vis[n.id]
            const p = pos[n.id]
            if (!v || v === 'HIDDEN' || !p) return null
            return (
              <NodeCard
                key={n.id}
                node={n}
                vis={v}
                graph={graph}
                state={state}
                style={{ left: p.x, top: p.y, width: CARD_W, height: CARD_H }}
                onOpen={() => onOpen(n)}
              />
            )
          })}
        </div>
      </div>
    </main>
  )
}

function NodeCard({
  node,
  vis,
  graph,
  state,
  style,
  onOpen,
}: {
  node: WorldNode
  vis: Visibility
  graph: Graph
  state: LearnerState
  style: CSSProperties
  onOpen: () => void
}) {
  // One step past the frontier: you can tell something is there, not what.
  if (vis === 'FOGGED') {
    return (
      <Card
        style={style}
        aria-label="Undiscovered area"
        className="bg-card/30 absolute flex items-center justify-center rounded-xl border-transparent p-3 blur-[5px] select-none"
      >
        <span aria-hidden="true" className="text-muted-foreground/60 text-2xl">
          ???
        </span>
      </Card>
    )
  }

  if (vis === 'LOCKED') {
    const reasons = lockReasons(node, graph, state)
    return (
      <Card
        style={style}
        className="bg-card/30 absolute gap-0 overflow-hidden rounded-xl p-3 opacity-70"
      >
        <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <span aria-hidden="true" className="opacity-50 grayscale">
            {node.emoji}
          </span>
          <span className="truncate">{node.title}</span>
          <Lock className="ml-auto size-3 shrink-0" />
        </div>
        <div className="mt-2 space-y-0.5">
          {reasons.slice(0, 2).map((r) => (
            <p key={r.title} className="text-muted-foreground/70 truncate text-[11px]">
              {r.title} {Math.round(r.have * 100)}
              <span className="text-muted-foreground/40"> / {Math.round(r.need * 100)}%</span>
            </p>
          ))}
        </div>
      </Card>
    )
  }

  const m = nodeMastery(node, state)
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault() // Space must activate, not scroll the map
          onOpen()
        }
      }}
      style={style}
      className={cn(
        'bg-card absolute cursor-pointer gap-0 rounded-xl p-3 text-left transition',
        'hover:border-brand/60 hover:bg-accent focus-visible:ring-ring/50 focus-visible:ring-2 focus-visible:outline-none',
      )}
    >
      <div className="flex items-center gap-1.5 text-sm">
        <span aria-hidden="true">{node.emoji}</span>
        <span className="truncate font-medium">{node.title}</span>
      </div>
      <p className="text-muted-foreground mt-1 line-clamp-2 text-[11px] leading-snug">
        {node.blurb}
      </p>
      <div className="absolute inset-x-3 bottom-3">
        <div
          role="progressbar"
          aria-label={`${node.title} mastery`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(m * 100)}
          className="bg-secondary h-1 overflow-hidden rounded-full"
        >
          <div
            className="bg-brand h-full rounded-full transition-[width] duration-700"
            style={{ width: `${Math.round(m * 100)}%` }}
          />
        </div>
      </div>
    </Card>
  )
}
