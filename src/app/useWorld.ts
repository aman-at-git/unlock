import { useCallback, useEffect, useState } from 'react'
import type { Evidence, Graph, LearnerState } from '@/types'
import { applyEvidence, computeUnlocked, emptyState, newlyUnlocked } from '@/engine/engine'
import { generateWorld } from '@/ai/gemini'
import { FIXTURE_GRAPH } from '@/engine/fixture'
import { getStore, type Store } from '@/lib/store'
import { MAX_GOAL_LENGTH } from '@/lib/limits'
import { log } from '@/lib/log'

/**
 * Owns everything the app knows about the learner. All mutation goes through
 * `record`, which is the only place mastery is allowed to change.
 */
export function useWorld(uid: string | null) {
  const [store, setStore] = useState<Store | null>(null)
  const [graph, setGraph] = useState<Graph | null>(null)
  const [state, setState] = useState<LearnerState>(emptyState)
  const [booting, setBooting] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [reveal, setReveal] = useState<string[]>([]) // node ids to announce

  // Reloads whenever the signed-in user changes, so signing out and back in as
  // someone else can never show the previous learner's world.
  useEffect(() => {
    let alive = true
    setBooting(true)
    setGraph(null)
    setState(emptyState())

    if (!uid) {
      setStore(null)
      setBooting(false)
      return
    }

    void (async () => {
      try {
        const userStore = await getStore(uid)
        if (!alive) return
        setStore(userStore)
        const [loadedGraph, loadedState] = await Promise.all([
          userStore.loadGraph(),
          userStore.loadState(),
        ])
        if (!alive) return
        if (loadedGraph) setGraph(loadedGraph)
        if (loadedState) setState({ ...emptyState(), ...loadedState })
      } catch (e) {
        // A failed load means a fresh world, not a hung splash screen.
        log.error('failed to load saved world — starting fresh', e)
      } finally {
        if (alive) setBooting(false)
      }
    })()

    return () => {
      alive = false
    }
  }, [uid])

  const persist = useCallback(
    async (g: Graph | null, st: LearnerState) => {
      if (!store) return
      if (g) await store.saveGraph(g)
      await store.saveState(st)
    },
    [store],
  )

  /** Onboarding: turn a goal into a world. Falls back to the fixture if Gemini fails. */
  const createWorld = useCallback(
    async (rawGoal: string) => {
      // The UI caps this too; enforcing it here as well keeps prompt size bounded
      // no matter who calls.
      const goal = rawGoal.trim().slice(0, MAX_GOAL_LENGTH)
      setBusy('Building your world…')
      let g: Graph
      try {
        g = await generateWorld(goal)
      } catch (e) {
        log.error('world generation failed, using fixture', e)
        g = { ...FIXTURE_GRAPH, goal }
      }
      const fresh = { ...emptyState(), unlocked: computeUnlocked(g, emptyState()) }
      setGraph(g)
      setState(fresh)
      await persist(g, fresh)
      setBusy(null)
      return g
    },
    [persist],
  )

  /**
   * The only path by which a graded answer becomes progress.
   *
   * Gemini's evidence goes in, the engine decides what it means, and unlocks are
   * computed here rather than anywhere a component could reach them.
   */
  const record = useCallback(
    async (
      evidence: Evidence,
      opts: { nodeId?: string; strategy?: string; selfConfidence?: number } = {},
    ) => {
      if (!graph) return
      const next = applyEvidence(state, evidence, opts)
      const fresh = newlyUnlocked(graph, next)
      next.unlocked = computeUnlocked(graph, next)
      setState(next)
      if (fresh.length) setReveal(fresh)
      await persist(null, next)
      return { next, fresh }
    },
    [graph, state, persist],
  )

  const overwrite = useCallback(
    async (st: LearnerState, g?: Graph) => {
      if (g) setGraph(g)
      const withUnlocks = { ...st, unlocked: computeUnlocked(g ?? graph ?? FIXTURE_GRAPH, st) }
      setState(withUnlocks)
      await persist(g ?? null, withUnlocks)
    },
    [graph, persist],
  )

  const reset = useCallback(async () => {
    await store?.clear()
    setGraph(null)
    setState(emptyState())
    setReveal([])
  }, [store])

  return {
    store,
    graph,
    state,
    booting,
    busy,
    reveal,
    clearReveal: () => setReveal([]),
    createWorld,
    record,
    overwrite,
    reset,
  }
}

export type World = ReturnType<typeof useWorld>
