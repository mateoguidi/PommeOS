let context: AudioContext | null = null
let allowed = false

export function audioContext(): AudioContext | null {
  if (!allowed || typeof window === 'undefined' || !('AudioContext' in window)) return null
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

if (typeof window !== 'undefined') {
  const allow = () => {
    allowed = true
    audioContext()
  }
  window.addEventListener('pointerdown', allow, { once: true, capture: true })
  window.addEventListener('keydown', allow, { once: true, capture: true })
}

let noise: AudioBuffer | null = null

export function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === ctx.sampleRate) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}
