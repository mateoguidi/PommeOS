import { useSyncExternalStore } from 'react'
import { useSettings } from './store/settings'
import type { OS } from './types'

const coarsePointer = '(pointer: coarse)'
const narrowViewport = '(max-width: 639px)'

function detectOS(): OS {
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  const ua = nav.userAgent

  if (nav.userAgentData?.mobile) return 'ios'
  if (/iPhone|iPod|iPad|Android/i.test(ua)) return 'ios'
  if (/Macintosh/.test(ua) && nav.maxTouchPoints > 1) return 'ios'
  if (window.matchMedia(coarsePointer).matches && window.innerWidth < 1024) return 'ios'
  if (window.matchMedia(narrowViewport).matches) return 'ios'
  return 'macos'
}

function subscribe(onChange: () => void) {
  const queries = [coarsePointer, narrowViewport].map((q) => window.matchMedia(q))
  queries.forEach((mq) => mq.addEventListener('change', onChange))
  return () => queries.forEach((mq) => mq.removeEventListener('change', onChange))
}

function readQueryOverride(): OS | null {
  const value = new URLSearchParams(window.location.search).get('os')
  return value === 'ios' || value === 'macos' ? value : null
}

export function useDevice(): OS {
  const detected = useSyncExternalStore(subscribe, detectOS)
  const override = useSettings((s) => s.osOverride)
  return readQueryOverride() ?? (override === 'auto' ? detected : override)
}
