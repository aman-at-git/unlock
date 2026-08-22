import type { Graph, LearnerState } from '@/types'
import { FIXTURE_GRAPH } from '@/engine/fixture'
import { emptyState } from '@/engine/engine'

/**
 * A learner mid-journey, for the stage run.
 *
 * Playing through twenty minutes of missions live is how demos die, so the exact
 * state the pitch depends on is constructed here:
 *
 *   • particles sits at 41% while the learner reports 89% confidence — the
 *     overconfidence flag fires on the profile screen
 *   • particles is the single blocker for TWO locked areas, so fixing it opens
 *     the map visibly rather than by one card
 *   • polite_requests already has two recorded failures, so the root-cause probe
 *     is armed and offers "fix particles first" the moment you tap it
 *   • train_station sits just under threshold on both prereqs — visible tension
 *
 * Result: 8 unlocked, 3 locked-with-reasons, 3 fogged. Every visual state on screen
 * at once.
 */
export function demoState(): { graph: Graph; state: LearnerState } {
  const state: LearnerState = {
    ...emptyState(),
    skills: {
      vocabulary: { p: 0.82, n: 9 },
      politeness: { p: 0.75, n: 6 },
      hiragana: { p: 0.78, n: 7 },
      particles: { p: 0.41, n: 5 }, // the blocker
      sentence_order: { p: 0.38, n: 4 },
      listening: { p: 0.55, n: 5 },
      speaking: { p: 0.32, n: 3 },
      reading_signs: { p: 0.62, n: 4 },
    },
    confidence: {
      vocabulary: 0.8,
      politeness: 0.7,
      hiragana: 0.75,
      particles: 0.89, // 89% sure, 41% right
      sentence_order: 0.45,
      listening: 0.5,
      speaking: 0.35,
      reading_signs: 0.6,
    },
    // Keys must be members of STRATEGIES — bestStrategy feeds the winner straight
    // into mission generation.
    strategyScores: {
      'worked example': 18,
      'real-world analogy': 4,
      'simple explanation': -3,
    },
    failures: { polite_requests: 2 }, // arms the root-cause probe
  }

  return { graph: FIXTURE_GRAPH, state }
}
