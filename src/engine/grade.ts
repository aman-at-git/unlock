import type { Evidence, MissionItem } from '../types'

/**
 * Multiple choice is graded here, not by the model.
 *
 * We hold the answer key, so sending an MCQ to Gemini costs a 1-3s round trip to
 * learn something we already know — and worse, the model can disagree with the
 * option the learner can see they picked. Local grading is instant, free, and can
 * never contradict the screen. Free-text and spoken answers still go to the model;
 * those genuinely need judgement.
 */

/** Score a demonstrated skill gets on a correct pick. Below 1 because one right
 *  tap out of three options is decent evidence, not proof. */
export const MCQ_CORRECT_SCORE = 0.85

/** Score on a wrong pick. Above 0 because a plausible-distractor miss still shows
 *  partial engagement with the material. */
export const MCQ_WRONG_SCORE = 0.25

export function isMcqCorrect(item: MissionItem, answer: string): boolean {
  return answer.trim() === item.answer.trim()
}

/**
 * Full evidence for an MCQ answer, shaped exactly like the model's output so the
 * engine treats both sources identically downstream.
 */
export function gradeMcq(item: MissionItem, answer: string, skills: string[]): Evidence {
  const right = isMcqCorrect(item, answer)
  return {
    correct: right,
    skillScores: skills.map((skill) => ({
      skill,
      score: right ? MCQ_CORRECT_SCORE : MCQ_WRONG_SCORE,
    })),
    misconception: null,
    feedback: right ? 'That’s the one.' : `Not this time — the answer is “${item.answer}”.`,
    // Typed/tapped input carries no confidence signal; the learner's own
    // self-report (asked in the UI) is what applyEvidence will actually use.
    learnerConfidenceSignal: 0.5,
  }
}
