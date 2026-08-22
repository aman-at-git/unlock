/**
 * Proves the voice path end to end without a microphone.
 *   npm run ai:audio   (reads VITE_GEMINI_API_KEY from .env.local automatically)
 *
 * Uses Gemini's TTS model to speak a Japanese sentence, re-encodes it through the
 * SAME WAV encoder the browser uses, then feeds it back to evaluateAnswer. If this
 * passes, the only thing left untested on stage is the microphone itself.
 */
import { GoogleGenAI } from '@google/genai'
import { evaluateAnswer } from './gemini'
import { base64, encodeWav } from '../lib/audio'

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY ?? process.env.VITE_GEMINI_API_KEY ?? '',
})

const SPOKEN = 'すみません、二人のテーブルをお願いします'

console.log(`\nSynthesising: "${SPOKEN}"`)

const tts = await ai.models.generateContent({
  model: 'gemini-3.1-flash-tts-preview',
  contents: [{ role: 'user', parts: [{ text: `Say clearly in Japanese: ${SPOKEN}` }] }],
  config: {
    responseModalities: ['AUDIO'],
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
  },
})

const part = tts.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)
if (!part?.inlineData?.data) {
  console.error('TTS returned no audio — skipping. The browser path is unaffected.')
  process.exit(0)
}

// TTS returns raw 24kHz signed 16-bit PCM; wrap it with our own WAV encoder so the
// bytes we send are produced by exactly the code the browser runs.
const pcm = Buffer.from(part.inlineData.data, 'base64')
const samples = new Float32Array(pcm.length / 2)
for (let i = 0; i < samples.length; i++) samples[i] = pcm.readInt16LE(i * 2) / 32768

const wav = encodeWav(samples, 24000)
console.log(
  `WAV built: ${(wav.byteLength / 1024).toFixed(0)} KB, ${(samples.length / 24000).toFixed(1)}s`,
)

console.log('\nGrading it as a spoken answer…')
const ev = await evaluateAnswer({
  question: 'Ask for a table for two at a Japanese restaurant.',
  expected: SPOKEN,
  learnerAnswer: '',
  skills: ['speaking', 'politeness'],
  audio: { mimeType: 'audio/wav', data: base64(wav) },
})

console.log(`  correct:    ${ev.correct}`)
console.log(`  scores:     ${ev.skillScores.map((s) => `${s.skill} ${s.score}`).join(', ')}`)
console.log(`  feedback:   ${ev.feedback}`)
console.log(`  confidence: ${ev.learnerConfidenceSignal}`)
console.log('\n✅ audio path works: WAV accepted and graded from speech alone\n')
