import type { Graph, WorldNode } from '@/types'

const NODE_COUNT = 14
const MAX_LEVEL = 3

/**
 * Rejects a model-generated graph that would break the game.
 *
 * The important rule is that prereqs must point to a STRICTLY LOWER level — that
 * makes the graph acyclic by construction, so there is no cycle detection to get
 * wrong. Returns null when the graph is fine, or a message to feed back to the model.
 */
export function validateGraph(nodes: WorldNode[] | undefined): string | null {
  if (!Array.isArray(nodes)) return 'nodes was not an array'
  if (nodes.length !== NODE_COUNT)
    return `expected exactly ${NODE_COUNT} nodes, got ${nodes.length}`

  const ids = new Set<string>()
  for (const n of nodes) {
    if (!n.id) return 'a node had no id'
    if (ids.has(n.id)) return `duplicate node id "${n.id}"`
    ids.add(n.id)
    if (!Array.isArray(n.skills) || n.skills.length === 0) return `node "${n.id}" has no skills`
    if (typeof n.level !== 'number' || n.level < 0 || n.level > MAX_LEVEL)
      return `node "${n.id}" has level ${n.level}, must be 0..${MAX_LEVEL}`
  }

  const roots = nodes.filter((n) => n.level === 0)
  const root = roots[0]
  if (roots.length !== 1 || !root) return `expected exactly 1 node at level 0, got ${roots.length}`
  if (root.prereqs?.length) return `the level 0 node "${root.id}" must have no prereqs`

  for (let lvl = 0; lvl <= MAX_LEVEL; lvl++) {
    if (!nodes.some((n) => n.level === lvl)) return `no nodes at level ${lvl}`
  }

  const byId = new Map(nodes.map((n) => [n.id, n]))
  for (const n of nodes) {
    const prereqs = n.prereqs ?? []
    if (prereqs.length > 3) return `node "${n.id}" has ${prereqs.length} prereqs, max 3`
    if (n.level > 0 && prereqs.length === 0)
      return `node "${n.id}" is above level 0 but has no prereqs`
    for (const p of prereqs) {
      const parent = byId.get(p)
      if (!parent) return `node "${n.id}" lists unknown prereq "${p}"`
      if (parent.level >= n.level)
        return `node "${n.id}" (level ${n.level}) cannot depend on "${p}" (level ${parent.level})`
    }
  }

  return null
}

/**
 * Fixes the faults a model actually makes, rather than asking it to try again.
 *
 * In practice the recurring one is an invented prereq id ("reading_fluency" when no
 * such node exists). Dropping a bad edge and re-attaching the orphan is deterministic
 * and instant; a retry costs several seconds and might fail the same way. Only
 * structural damage — wrong node count, a missing level — is worth re-rolling for.
 *
 * Never mutates the input — every node is copied up front, and later repairs
 * (root promotion, edge rewiring) touch only those copies.
 */
export function repairGraph(input: WorldNode[]): WorldNode[] {
  // Drop duplicate ids while copying every node, so later repairs never touch the
  // caller's objects.
  const seen = new Set<string>()
  let nodes: WorldNode[] = []
  for (const n of input) {
    if (!n?.id || seen.has(n.id)) continue
    seen.add(n.id)
    nodes.push({
      ...n,
      level: Math.max(0, Math.min(MAX_LEVEL, Math.round(n.level ?? 1))),
      prereqs: [...new Set(n.prereqs ?? [])],
      skills: n.skills ?? [],
    })
  }

  // exactly one starting area
  const byLevel = [...nodes].sort((a, b) => a.level - b.level)
  const roots = byLevel.filter((n) => n.level === 0)
  const lowest = byLevel[0]
  if (roots.length === 0 && lowest) {
    lowest.level = 0
  } else if (roots.length > 1) {
    for (const extra of roots.slice(1)) extra.level = 1
  }
  const rootId = nodes.find((n) => n.level === 0)?.id

  const levelOf = new Map(nodes.map((n) => [n.id, n.level]))

  nodes = nodes.map((n) => {
    if (n.level === 0) return { ...n, prereqs: [] }

    // keep only edges that exist and point strictly upward in the hierarchy
    let prereqs = n.prereqs.filter((p) => {
      const lvl = levelOf.get(p)
      return lvl !== undefined && lvl < n.level
    })

    // orphaned by the filter — reattach to the nearest node above it
    if (!prereqs.length) {
      const parent =
        nodes
          .filter((c) => c.level < n.level)
          .sort((a, b) => b.level - a.level)
          .find((c) => c.id !== n.id)?.id ?? rootId
      if (parent) prereqs = [parent]
    }

    return { ...n, prereqs: prereqs.slice(0, 3) }
  })

  return nodes
}

// Lookups happen inside nested loops (visibility, ancestors, lock reasons), so an
// index per graph beats a linear scan. WeakMap-keyed on the nodes array: a new or
// repaired graph gets a fresh index, an abandoned one gets collected.
const nodeIndex = new WeakMap<WorldNode[], Map<string, WorldNode>>()

export function nodeById(graph: Graph, id: string): WorldNode | undefined {
  let index = nodeIndex.get(graph.nodes)
  if (!index) {
    index = new Map(graph.nodes.map((n) => [n.id, n]))
    nodeIndex.set(graph.nodes, index)
  }
  return index.get(id)
}

/** Every distinct skill id in the graph. */
export function allSkills(graph: Graph): string[] {
  return [...new Set(graph.nodes.flatMap((n) => n.skills))]
}

/** Transitive prereq closure of a node, nearest first. */
export function ancestors(graph: Graph, id: string): WorldNode[] {
  const out: WorldNode[] = []
  const seen = new Set<string>([id])
  let frontier = nodeById(graph, id)?.prereqs ?? []

  while (frontier.length) {
    const next: string[] = []
    for (const pid of frontier) {
      if (seen.has(pid)) continue
      seen.add(pid)
      const n = nodeById(graph, pid)
      if (n) {
        out.push(n)
        next.push(...n.prereqs)
      }
    }
    frontier = next
  }
  return out
}
