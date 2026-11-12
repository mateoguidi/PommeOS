import { audioContext, noiseBuffer } from './audio'
import { useSettings } from './store/settings'

export type Sound = 'startup' | 'lock' | 'unlock' | 'trash' | 'notification' | 'error'

interface Tone {
  frequency: number
  start: number
  duration: number
  gain: number
  type?: OscillatorType
}

function tones(ctx: AudioContext, out: AudioNode, list: Tone[]) {
  const now = ctx.currentTime
  for (const { frequency, start, duration, gain, type = 'sine' } of list) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.value = frequency
    const t0 = now + start
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, duration / 4))
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
    osc.connect(env).connect(out)
    osc.start(t0)
    osc.stop(t0 + duration + 0.05)
  }
}

const sounds: Record<Sound, (ctx: AudioContext, out: AudioNode) => void> = {
  startup: (ctx, out) =>
    tones(
      ctx,
      out,
      [174.6, 261.6, 349.2, 440, 523.3].map((frequency, i) => ({
        frequency,
        start: i * 0.012,
        duration: 2.4,
        gain: 0.05,
        type: i % 2 ? 'triangle' : 'sine',
      })),
    ),
  lock: (ctx, out) => tones(ctx, out, [{ frequency: 520, start: 0, duration: 0.09, gain: 0.08, type: 'triangle' }]),
  unlock: (ctx, out) =>
    tones(ctx, out, [
      { frequency: 660, start: 0, duration: 0.12, gain: 0.06, type: 'triangle' },
      { frequency: 990, start: 0.07, duration: 0.18, gain: 0.05, type: 'triangle' },
    ]),
  notification: (ctx, out) =>
    tones(ctx, out, [
      { frequency: 1046.5, start: 0, duration: 0.35, gain: 0.06 },
      { frequency: 1568, start: 0.11, duration: 0.5, gain: 0.05 },
    ]),
  error: (ctx, out) =>
    tones(ctx, out, [
      { frequency: 220, start: 0, duration: 0.16, gain: 0.07, type: 'square' },
      { frequency: 196, start: 0.1, duration: 0.2, gain: 0.06, type: 'square' },
    ]),
  trash: (ctx, out) => {
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.8
    const env = ctx.createGain()
    const now = ctx.currentTime
    filter.frequency.setValueAtTime(3200, now)
    filter.frequency.exponentialRampToValueAtTime(500, now + 0.45)
    env.gain.setValueAtTime(0.0001, now)
    env.gain.exponentialRampToValueAtTime(0.25, now + 0.02)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
    source.connect(filter).connect(env).connect(out)
    source.start(now)
    source.stop(now + 0.55)
  },
}

export function playSound(sound: Sound) {
  const { sounds: on, volume } = useSettings.getState()
  if (!on || volume === 0) return
  const ctx = audioContext()
  if (!ctx || ctx.state !== 'running') return
  const out = ctx.createGain()
  out.gain.value = volume
  out.connect(ctx.destination)
  sounds[sound](ctx, out)
}
