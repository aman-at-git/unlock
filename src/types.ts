// Shared shapes. The engine and the AI layer both speak these.

export type WorldNode = {
  id: string // "particles"
  title: string // "Particles Alley"
  emoji: string
  blurb: string // one line, shown on the card
  level: number // 0..3, drives Y position in the map layout
  prereqs: string[] // node ids, max 3, must reference an earlier level
  skills: string[] // skill ids this node trains
}

export type Graph = {
  goal: string
  subject: string
  nodes: WorldNode[]
}

export type SkillMastery = {
  p: number // mastery 0..1
  n: number // attempts seen, drives the learning rate
}

export type LearnerState = {
  skills: Record<string, SkillMastery>
  confidence: Record<string, number> // self-reported 0..1
  strategyScores: Record<string, number> // "analogy" -> +4
  unlocked: string[] // node ids, append-only
  failures: Record<string, number> // nodeId -> consecutive failed missions
}

export type Visibility = 'UNLOCKED' | 'LOCKED' | 'FOGGED' | 'HIDDEN'

export type MissionType = 'challenge' | 'build' | 'roleplay'

// Flat rather than a discriminated union: Gemini's responseSchema handles optional
// fields far more reliably than anyOf.
//
// `answer` is required for every kind. It was optional at first and the model simply
// stopped filling it in, which left multiple-choice items with no ground truth.
export type MissionItem = {
  kind: 'mcq' | 'short' | 'build'
  question: string
  answer: string // the correct answer; for mcq it must match one of `choices` exactly
  choices?: string[] // mcq
  tiles?: string[] // build — word tiles, pre-shuffled
  skills: string[]
}

export type Mission = {
  type: MissionType
  nodeId: string
  title: string
  strategy: string // which teaching strategy this was generated with
  prompt: string // instruction shown to the learner
  items: MissionItem[]
  scenario?: string // roleplay only
}

// What Gemini returns after grading. Note what is NOT here: mastery_delta and
// unlock. Those are app-owned (see plan §Architecture). The model reports
// evidence; the engine decides what it means.
export type Evidence = {
  correct: boolean
  skillScores: { skill: string; score: number }[] // 0..1 per skill
  misconception: string | null
  feedback: string
  learnerConfidenceSignal: number // 0..1, how sure the learner sounded
}

export type Explanation = {
  text: string
  strategy: string
}

export const STRATEGIES = [
  'simple explanation',
  'real-world analogy',
  'visual description',
  'worked example',
  'socratic questioning',
] as const
