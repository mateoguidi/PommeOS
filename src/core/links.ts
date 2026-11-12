import { useEffect } from 'react'
import { create } from 'zustand'

interface BrowserState {
  history: (string | null)[]
  index: number
  navigate: (url: string | null) => void
  go: (delta: 1 | -1) => void
}

export const useBrowser = create<BrowserState>()((set) => ({
  history: [null],
  index: 0,
  navigate: (url) =>
    set(({ history, index }) =>
      history[index] === url ? {} : { history: [...history.slice(0, index + 1), url], index: index + 1 },
    ),
  go: (delta) => set(({ history, index }) => ({ index: Math.min(history.length - 1, Math.max(0, index + delta)) })),
}))

export const selectUrl = (s: BrowserState) => s.history[s.index] ?? null

type LinkHandler = (url: string) => void
export const openInNewTab: LinkHandler = (url) => window.open(url, '_blank', 'noopener,noreferrer')
const newTab = openInNewTab
let handler: LinkHandler = newTab

export function setLinkHandler(next: LinkHandler) {
  handler = next
  return () => {
    handler = newTab
  }
}

export function openUrl(url: string) {
  handler(url)
}

export function useLinkInterception() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || link.hasAttribute('download')) return
      const url = new URL(link.href, window.location.href)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return
      e.preventDefault()
      openUrl(url.href)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}
