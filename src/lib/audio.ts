/**
 * Microphone capture that produces something Gemini will definitely accept.
 *
 * MediaRecorder hands back WebM/Opus in Chrome and MP4/AAC in Safari, and WebM is
 * not among the inline audio types the API documents. Rather than gamble on the
 * browser the demo laptop happens to run, decode whatever was recorded and re-encode
 * it as 16 kHz mono WAV — universally accepted, and small enough to keep the round
 * trip quick.
 */

export type Recording = { mimeType: string; data: string }

export type Recorder = { stop: () => Promise<Recording>; cancel: () => void }

export async function startRecording(): Promise<Recorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const chunks: Blob[] = []

  // Let the browser pick its own container; we re-encode anyway.
  const rec = new MediaRecorder(stream)
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  rec.start()

  const cleanup = () => stream.getTracks().forEach((t) => t.stop())

  return {
    cancel: () => {
      if (rec.state !== 'inactive') rec.stop()
      cleanup()
    },
    stop: () =>
      new Promise<Recording>((resolve, reject) => {
        rec.onstop = async () => {
          cleanup()
          try {
            resolve(await toWav(new Blob(chunks, { type: rec.mimeType })))
          } catch (e) {
            reject(e)
          }
        }
        if (rec.state === 'inactive') reject(new Error('recorder already stopped'))
        else rec.stop()
      }),
  }
}

const TARGET_RATE = 16000

async function toWav(blob: Blob): Promise<Recording> {
  const ctx = new AudioContext()
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
    const mono = downmix(decoded)
    const pcm = resample(mono, decoded.sampleRate, TARGET_RATE)
    return {
      mimeType: 'audio/wav',
      data: base64(encodeWav(pcm, TARGET_RATE)),
    }
  } finally {
    void ctx.close()
  }
}

function downmix(buf: AudioBuffer): Float32Array {
  if (buf.numberOfChannels === 1) return buf.getChannelData(0)
  const out = new Float32Array(buf.length)
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c)
    for (let i = 0; i < buf.length; i++)
      out[i] = (out[i] ?? 0) + (ch[i] ?? 0) / buf.numberOfChannels
  }
  return out
}

/** Linear interpolation is plenty for speech at this bitrate. */
function resample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input
  const ratio = from / to
  const out = new Float32Array(Math.floor(input.length / ratio))
  for (let i = 0; i < out.length; i++) {
    const pos = i * ratio
    const lo = input[Math.floor(pos)] ?? 0
    const hi = input[Math.min(Math.floor(pos) + 1, input.length - 1)] ?? lo
    out[i] = lo + (hi - lo) * (pos - Math.floor(pos))
  }
  return out
}

/** Exported so the audio probe can exercise the real encoder, not a copy of it. */
export function encodeWav(samples: Float32Array, rate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const str = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i))
  }

  str(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  view.setUint32(16, 16, true) // chunk size
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true) // byte rate
  view.setUint16(32, 2, true) // block align
  view.setUint16(34, 16, true) // bits per sample
  str(36, 'data')
  view.setUint32(40, samples.length * 2, true)

  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0))
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return buffer
}

export function base64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let s = ''
  // chunked so a long recording cannot blow the argument limit on spread
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(s)
}
