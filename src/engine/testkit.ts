/**
 * Shared helpers and fixtures for the engine's two test layers — the terminal
 * selftest (`npm run engine`) and the Vitest suite (`npm test`) — so one behaviour
 * set is asserted from one definition.
 */
import type { Evidence, LearnerState, MissionItem } from '@/types'
import { applyEvidence } from '@/engine/engine'

/** Synthetic graded-answer evidence, shaped exactly like the model's output. */
export const answer = (
  skills: string[],
  score: number,
  correct = score >= 0.6,
  conf = 0.5,
): Evidence => ({
  correct,
  skillScores: skills.map((skill) => ({ skill, score })),
  misconception: null,
  feedback: '',
  learnerConfidenceSignal: conf,
})

/** Applies the same evidence repeatedly — the "practice N times" shorthand. */
export const drill = (
  state: LearnerState,
  skills: string[],
  score: number,
  times: number,
): LearnerState => {
  let s = state
  for (let i = 0; i < times; i++) s = applyEvidence(s, answer(skills, score))
  return s
}

/** An MCQ with a known answer key, for the local grader. */
export const MCQ_ITEM: MissionItem = {
  kind: 'mcq',
  question: 'Which particle marks the object?',
  answer: 'を',
  choices: ['は', 'を', 'に'],
  skills: ['particles'],
}

/** Capitalised opener + terminal full stop: gives its own order away twice. */
export const LEAKY_BUILD_ITEM: MissionItem = {
  kind: 'build',
  question: 'Arrange these steps to define a consistent savings habit.',
  answer: 'Transfer ten dollars every Friday to savings.',
  tiles: ['every Friday', 'Transfer ten dollars', 'to savings.'],
  skills: ['habits'],
}

/** Opens with the pronoun "I", which must never be lower-cased. */
export const PRONOUN_BUILD_ITEM: MissionItem = {
  kind: 'build',
  question: 'Assemble the expense.',
  answer: 'I pay eight hundred dollars for rent',
  tiles: ['for rent', 'I pay', 'eight hundred dollars'],
  skills: ['budgeting'],
}

/** Non-cased script — de-telling must pass it through untouched. */
export const JAPANESE_BUILD_ITEM: MissionItem = {
  kind: 'build',
  question: 'Build the sentence.',
  answer: '私は りんごを 食べます',
  tiles: ['食べます', '私は', 'りんごを'],
  skills: ['particles'],
}
