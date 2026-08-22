import { GoogleGenAI } from '@google/genai'
import { log } from '@/lib/log'

export const MODEL = 'gemini-3.1-flash-lite'
export const TTS_MODEL = 'gemini-3.1-flash-tts-preview'

/** Sampling temperature for every structured call — creative but schema-stable. */
const TEMPERATURE = 0.7

// Retry tuning. Transient failures (429s especially) are retried with the delay the
// API asks for; validation failures get exactly one corrective retry because a
// second rarely helps and each one costs seconds of demo time.
const MAX_TRANSIENT_ATTEMPTS = 4
const MAX_VALIDATION_ATTEMPTS = 2
const MAX_BACKOFF_MS = 30_000
const BACKOFF_BASE_MS = 2_000
const BACKOFF_JITTER_MS = 500

// Reads from Vite in the browser, or the environment under node — so the prompts can
// be exercised from the terminal (`npm run ai`) instead of only through the UI. The
// terminal scripts load .env.local via node's --env-file-if-exists, so the same
// VITE_GEMINI_API_KEY works everywhere; GEMINI_API_KEY is kept as an override.
const nodeEnv = (globalThis as { process?: { env?: Record<string, string> } }).process?.env
const apiKey =
  (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined) ??
  nodeEnv?.GEMINI_API_KEY ??
  nodeEnv?.VITE_GEMINI_API_KEY

if (!apiKey) {
  log.warn('no Gemini key — set VITE_GEMINI_API_KEY in .env.local')
}

const ai = new GoogleGenAI({ apiKey: apiKey ?? '' })

/**
 * The one SDK instance. Exposed for the terminal harnesses (e.g. the TTS audio
 * probe) so nothing else re-derives the key or constructs a second client.
 */
export function getClient(): GoogleGenAI {
  return ai
}

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The API tells us how long to wait; prefer that over guessing. */
function retryAfterMs(err: unknown, attempt: number): number {
  const askedFor = /"retryDelay":\s*"(\d+(?:\.\d+)?)s"/.exec(
    String((err as Error)?.message ?? ''),
  )?.[1]
  if (askedFor !== undefined) return Math.ceil(parseFloat(askedFor) * 1000) + BACKOFF_JITTER_MS
  return (
    Math.min(MAX_BACKOFF_MS, 2 ** attempt * BACKOFF_BASE_MS) + Math.random() * BACKOFF_JITTER_MS
  )
}

const TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504])

/**
 * Survives the free tier's 15 requests/minute cap.
 *
 * Without this a burst — generating a world, then a diagnostic, then a mission —
 * throws a raw 429 straight into the UI. Quota is a matter of *when*, not *if*,
 * so waiting the interval the API asks for is the difference between a two second
 * pause and a dead demo.
 */
async function generateWithRetry(req: Parameters<typeof ai.models.generateContent>[0]) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ai.models.generateContent(req)
    } catch (err) {
      const status = (err as { status?: number })?.status
      if (!status || !TRANSIENT_STATUSES.has(status) || attempt >= MAX_TRANSIENT_ATTEMPTS - 1) {
        throw err
      }
      const wait = retryAfterMs(err, attempt)
      log.warn(`${status} from Gemini — retrying in ${Math.round(wait / 1000)}s`)
      await sleep(wait)
    }
  }
}

/**
 * The single seam between the app and Gemini. Retry, JSON parsing and schema
 * enforcement all live here so no component ever touches the SDK directly.
 *
 * @throws Error when the model still fails validation after
 *   {@link MAX_VALIDATION_ATTEMPTS} corrective attempts, or rethrows the SDK error
 *   for non-transient failures — callers surface either to the user.
 */
export async function callAI<T>(
  system: string,
  parts: Part[],
  schema: object,
  validate?: (v: T) => string | null,
): Promise<T> {
  let lastErr = ''

  for (let attempt = 0; attempt < MAX_VALIDATION_ATTEMPTS; attempt++) {
    const contents = [
      {
        role: 'user',
        parts: lastErr
          ? [...parts, { text: `Your last reply was rejected: ${lastErr}. Fix it.` }]
          : parts,
      },
    ]

    const res = await generateWithRetry({
      model: MODEL,
      contents,
      config: {
        systemInstruction: system,
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: TEMPERATURE,
      },
    })

    const raw = res.text
    if (!raw) {
      lastErr = 'empty response'
      continue
    }

    let parsed: T
    try {
      parsed = JSON.parse(raw) as T
    } catch {
      lastErr = 'not valid JSON'
      continue
    }

    const problem = validate?.(parsed)
    if (problem) {
      lastErr = problem
      continue
    }
    return parsed
  }

  throw new Error(`Gemini failed after ${MAX_VALIDATION_ATTEMPTS} attempts: ${lastErr}`)
}
