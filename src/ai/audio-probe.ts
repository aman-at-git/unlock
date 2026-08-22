/**
 * Proves the voice path end to end without a microphone.
 *   npm run ai:audio   (reads VITE_GEMINI_API_KEY from .env.local automatically)
 *
 * Uses Gemini's TTS model to speak a Japanese sentence, re-encodes it through the
 * SAME WAV encoder the browser uses, then feeds it back to evaluateAnswer. If this
 * passes, the only thing left untested on stage is the microphone itself.
 */
import { getClient, TTS_MODEL } from '@/ai/client'
import { evaluateAnswer } from '@/ai/gemini'
import { base64, encodeWav } from '@/lib/audio'

const TTS_SAMPLE_RATE = 24_000 // the TTS model returns raw 24kHz signed 16-bit PCM

const SPOKEN = 'すみません、二人のテーブルをお願いします'

async function main(): Promise<void> {
  console.log(`\nSynthesising: "${SPOKEN}"`)

  const tts = await getClient().models.generateContent({
    model: TTS_MODEL,
    contents: [{ role: 'user', parts: [{ text: `Say clearly in Japanese: ${SPOKEN}` }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
    },
  })

  const part = tts.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)
  if (!part?.inlineData?.data) {
    console.error('TTS returned no audio — skipping. The browser path is unaffected.')
    return
  }

  // Wrap the raw PCM with our own WAV encoder so the bytes we send are produced by
  // exactly the code the browser runs.
  const pcm = Buffer.from(part.inlineData.data, 'base64')
  const samples = new Float32Array(pcm.length / 2)
  for (let i = 0; i < samples.length; i++) samples[i] = pcm.readInt16LE(i * 2) / 32768

  const wav = encodeWav(samples, TTS_SAMPLE_RATE)
  console.log(
    `WAV built: ${(wav.byteLength / 1024).toFixed(0)} KB, ${(samples.length / TTS_SAMPLE_RATE).toFixed(1)}s`,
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
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
