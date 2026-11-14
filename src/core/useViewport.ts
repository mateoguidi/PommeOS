import { useSyncExternalStore } from 'react'

interface Viewport {
  width: number
  height: number
}

let cached: Viewport = { width: 0, height: 0 }

function getSnapshot(): Viewport {
  if (cached.width !== window.innerWidth || cached.height !== window.innerHeight) {
    cached = { width: window.innerWidth, height: window.innerHeight }
  }
  return cached
}

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

export function useViewport(): Viewport {
  return useSyncExternalStore(subscribe, getSnapshot)
}
