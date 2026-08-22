import { Suspense, lazy, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Lightbulb, Sparkles } from 'lucide-react'
import type { Mission as MissionT, WorldNode } from '@/types'
import { useWorld } from '@/app/useWorld'
import { demoState } from '@/app/demo'
import { findRootCause, shouldProbe } from '@/engine/engine'
import { nodeById } from '@/engine/graph'
import { formatSkill } from '@/lib/format'
import { useAuth } from '@/lib/auth'
import { Onboarding } from '@/screens/Onboarding'
import { WorldMap } from '@/screens/WorldMap'
import { Mission } from '@/screens/Mission'
import { Profile } from '@/screens/Profile'
import { Diagnostic } from '@/screens/Diagnostic'
import { TopBar } from '@/components/TopBar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

// The marketing page is the biggest screen and only ever seen signed-out — keep it
// out of the main chunk so the app itself loads lean.
const Landing = lazy(() => import('@/screens/Landing').then((m) => ({ default: m.Landing })))

type View =
  | { s: 'map' }
  | { s: 'profile' }
  | { s: 'diagnostic' }
  | { s: 'mission'; node: WorldNode; type: MissionT['type']; focusSkill?: string }

export default function App() {
  const auth = useAuth()
  const world = useWorld(auth.user?.uid ?? null)
  const [view, setView] = useState<View>({ s: 'map' })
  const [picking, setPicking] = useState<WorldNode | null>(null)

  if (auth.loading) return <Centered>…</Centered>

  if (!auth.user) {
    return (
      <Suspense fallback={<Centered>…</Centered>}>
        <Landing
          onGoogle={() => void auth.signInGoogle()}
          onGuest={() => void auth.continueAsGuest()}
          error={auth.error}
        />
      </Suspense>
    )
  }

  const bar = (
    <TopBar
      user={auth.user}
      backend={world.store?.backend ?? null}
      onSignOut={() => void auth.signOut()}
      onHome={() => setView({ s: 'map' })}
      onProfile={world.graph ? () => setView({ s: 'profile' }) : undefined}
    />
  )

  if (world.booting) return <Centered>…</Centered>

  if (!world.graph) {
    return (
      <>
        {bar}
        <Onboarding
          busy={world.busy}
          onStart={async (goal) => {
            await world.createWorld(goal)
            setView({ s: 'diagnostic' }) // placement check before the map opens
          }}
          onDemo={() => {
            const { graph, state } = demoState()
            void world.overwrite(state, graph)
            setView({ s: 'map' })
          }}
        />
      </>
    )
  }

  // Missions and the diagnostic stay chrome-free — one thing on screen at a time.
  if (view.s === 'diagnostic') {
    return <Diagnostic world={world} onDone={() => setView({ s: 'map' })} />
  }

  return (
    <>
      {view.s !== 'mission' && bar}

      {view.s === 'map' && (
        <WorldMap
          graph={world.graph}
          state={world.state}
          onOpen={setPicking}
          onProfile={() => setView({ s: 'profile' })}
        />
      )}

      {view.s === 'profile' && (
        <Profile
          graph={world.graph}
          state={world.state}
          onBack={() => setView({ s: 'map' })}
          onReset={() => void world.reset()}
        />
      )}

      {view.s === 'mission' && (
        <Mission
          key={`${view.node.id}-${view.type}-${view.focusSkill ?? ''}`}
          node={view.node}
          type={view.type}
          focusSkill={view.focusSkill}
          world={world}
          onExit={() => setView({ s: 'map' })}
        />
      )}

      <MissionPicker
        node={picking}
        world={world}
        onClose={() => setPicking(null)}
        onPick={(type, focusSkill) => {
          if (!picking) return
          const node = picking
          setPicking(null)
          setView({ s: 'mission', node, type, focusSkill })
        }}
      />

      <Reveal
        titles={world.reveal
          .map((id) => (world.graph ? nodeById(world.graph, id) : undefined))
          .filter((n): n is WorldNode => !!n)
          .map((n) => `${n.emoji} ${n.title}`)}
        onClose={world.clearReveal}
      />
    </>
  )
}

/** Learner choice, plus the entry point for a root-cause probe when one is armed. */
function MissionPicker({
  node,
  world,
  onClose,
  onPick,
}: {
  node: WorldNode | null
  world: ReturnType<typeof useWorld>
  onClose: () => void
  onPick: (type: MissionT['type'], focusSkill?: string) => void
}) {
  const cause = useMemo(
    () =>
      node && shouldProbe(node.id, world.state) && world.graph
        ? findRootCause(node.id, world.graph, world.state)
        : null,
    [node, world.graph, world.state],
  )

  const options: { type: MissionT['type']; label: string; hint: string }[] = [
    { type: 'challenge', label: 'Challenge', hint: 'Questions, mixed formats' },
    { type: 'build', label: 'Build', hint: 'Assemble it piece by piece' },
    { type: 'roleplay', label: 'Roleplay', hint: 'Speak your way through a scene' },
  ]

  return (
    <Dialog open={!!node} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span aria-hidden="true">{node?.emoji}</span>
            {node?.title}
          </DialogTitle>
          <DialogDescription>{node?.blurb}</DialogDescription>
        </DialogHeader>

        {cause && (
          <button
            onClick={() => onPick('challenge', cause.skill)}
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-left transition hover:bg-amber-500/15"
          >
            <p className="flex items-center gap-1.5 text-xs tracking-wide text-amber-400">
              <Lightbulb className="size-3.5" /> RECOMMENDED
            </p>
            <p className="text-foreground/85 mt-1 text-sm">
              Fix <strong>{formatSkill(cause.skill)}</strong> first — it's what keeps tripping you
              here.
            </p>
          </button>
        )}

        <div className="space-y-2">
          {options.map((o) => (
            <Button
              key={o.type}
              variant="outline"
              onClick={() => onPick(o.type)}
              className="h-auto w-full flex-col items-start gap-0.5 px-4 py-3"
            >
              <span className="text-sm font-normal">{o.label}</span>
              <span className="text-muted-foreground text-xs font-normal">{o.hint}</span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Reveal({ titles, onClose }: { titles: string[]; onClose: () => void }) {
  return (
    <Dialog open={titles.length > 0} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="border-brand/30 bg-background/95 sm:max-w-md"
      >
        <div className="py-6 text-center">
          <Sparkles className="text-brand mx-auto size-6" />
          <DialogTitle className="text-brand mt-4 text-xs tracking-[0.3em]">
            NEW AREA DISCOVERED
          </DialogTitle>
          {titles.map((t) => (
            <p key={t} className="mt-4 text-3xl font-light">
              {t}
            </p>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-muted-foreground mt-8"
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const Centered = ({ children }: { children: ReactNode }) => (
  <div className="text-muted-foreground flex min-h-full items-center justify-center text-sm">
    {children}
  </div>
)
