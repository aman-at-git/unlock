/**
 * responseSchema definitions for every structured Gemini call. Kept together so the
 * shape the model is forced into can be compared against the app types in one look.
 */
import { Type } from '@google/genai'

const S = Type.STRING
const strArray = { type: Type.ARRAY, items: { type: S } }

export const WORLD_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    subject: { type: S },
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: S },
          title: { type: S },
          emoji: { type: S },
          blurb: { type: S },
          level: { type: Type.INTEGER },
          prereqs: strArray,
          skills: strArray,
        },
        required: ['id', 'title', 'emoji', 'blurb', 'level', 'prereqs', 'skills'],
      },
    },
  },
  required: ['subject', 'nodes'],
}

export const MISSION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    scenario: { type: S },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kind: { type: S, enum: ['mcq', 'short', 'build'] },
          question: { type: S },
          answer: { type: S },
          choices: strArray,
          tiles: strArray,
          skills: strArray,
        },
        // `answer` is required. Left optional, the model omits it perhaps half the
        // time and the item becomes ungradeable.
        required: ['kind', 'question', 'answer', 'skills'],
      },
    },
  },
  required: ['items'],
}

export const EVIDENCE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    correct: { type: Type.BOOLEAN },
    // Array, not a map: responseSchema cannot express dynamic object keys.
    skillScores: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { skill: { type: S }, score: { type: Type.NUMBER } },
        required: ['skill', 'score'],
      },
    },
    misconception: { type: S },
    feedback: { type: S },
    learnerConfidenceSignal: { type: Type.NUMBER },
  },
  required: ['correct', 'skillScores', 'feedback', 'learnerConfidenceSignal'],
}

export const EXPLAIN_SCHEMA = {
  type: Type.OBJECT,
  properties: { text: { type: S }, strategy: { type: S } },
  required: ['text', 'strategy'],
}
