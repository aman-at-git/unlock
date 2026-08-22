/**
 * Caps on learner-typed text that ends up inside a prompt. Enforced in the UI via
 * maxLength and again at the AI seam — unbounded input is unbounded token spend on
 * a public key.
 */
export const MAX_GOAL_LENGTH = 200
export const MAX_ANSWER_LENGTH = 500

/** Hard cap applied at the AI seam itself, in case a caller bypasses the UI cap. */
export const MAX_PROMPTED_ANSWER_LENGTH = 2000
