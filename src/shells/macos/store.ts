import { create } from 'zustand'
import { getApp, type AppId } from '@/core/apps/registry'
import { openUrl } from '@/core/links'
import { playSound } from '@/core/sounds'

export const MENU_BAR_HEIGHT = 28
export const DOCK_RESERVE = 84

export interface WindowState {
  id: AppId
  x: number
  y: number
  width: number
  height: number
  z: number
  minimized: boolean
  maximized: boolean
  snap: 'left' | 'right' | null
}

interface DesktopState {
  windows: WindowState[]
  focusedId: AppId | null
  booting: boolean
  locked: boolean
  overview: boolean
  sleeping: boolean
  poweredOff: boolean
  nextZ: number
  open: (id: AppId) => void
  close: (id: AppId) => void
  focus: (id: AppId | null) => void
  minimize: (id: AppId) => void
  toggleMaximize: (id: AppId) => void
  tile: (id: AppId, to: 'left' | 'right' | 'max' | null) => void
  setRect: (id: AppId, rect: Partial<Pick<WindowState, 'x' | 'y' | 'width' | 'height' | 'snap'>>) => void
  setOverview: (overview: boolean) => void
  restoreAll: () => void
  restart: () => void
  lock: () => void
  unlock: () => void
  sleep: () => void
  wake: () => void
  shutDown: () => void
  powerOn: () => void
  finishBoot: () => void
}

const BOOT_KEY = 'pommeos:booted'

function shouldBoot() {
  try {
    return !sessionStorage.getItem(BOOT_KEY)
  } catch {
    return false
  }
}

function topmost(windows: WindowState[], except?: AppId): AppId | null {
  const visible = windows.filter((w) => !w.minimized && w.id !== except)
  if (visible.length === 0) return null
  return visible.reduce((a, b) => (b.z > a.z ? b : a)).id
}

function initialRect(id: AppId, openCount: number) {
  const config = getApp(id)?.window ?? { width: 600, height: 420 }
  const areaWidth = window.innerWidth
  const areaHeight = window.innerHeight - MENU_BAR_HEIGHT - DOCK_RESERVE
  const width = Math.min(config.width, areaWidth - 40)
  const height = Math.min(config.height, areaHeight - 20)
  const offset = (openCount % 6) * 26
  return {
    x: Math.max(0, Math.round((areaWidth - width) / 2) + offset),
    y: Math.max(0, Math.round((areaHeight - height) / 3) + offset),
    width,
    height,
  }
}

export const useDesktop = create<DesktopState>()((set, get) => ({
  windows: [],
  focusedId: null,
  booting: shouldBoot(),
  locked: true,
  overview: false,
  sleeping: false,
  poweredOff: false,
  nextZ: 1,

  open: (id) => {
    const app = getApp(id)
    if (!app) return
    if (app.href) {
      openUrl(app.href)
      return
    }
    const { windows, nextZ } = get()
    const existing = windows.find((w) => w.id === id)
    set({
      windows: existing
        ? windows.map((w) => (w.id === id ? { ...w, minimized: false, z: nextZ } : w))
        : [
            ...windows,
            { id, ...initialRect(id, windows.length), z: nextZ, minimized: false, maximized: false, snap: null },
          ],
      focusedId: id,
      overview: false,
      nextZ: nextZ + 1,
    })
  },

  close: (id) =>
    set(({ windows, focusedId }) => ({
      windows: windows.filter((w) => w.id !== id),
      focusedId: focusedId === id ? topmost(windows, id) : focusedId,
    })),

  focus: (id) => {
    const { windows, focusedId, nextZ } = get()
    if (id === focusedId) return
    if (id === null) {
      set({ focusedId: null })
      return
    }
    set({
      windows: windows.map((w) => (w.id === id ? { ...w, z: nextZ } : w)),
      focusedId: id,
      nextZ: nextZ + 1,
    })
  },

  minimize: (id) =>
    set(({ windows, focusedId }) => ({
      windows: windows.map((w) => (w.id === id ? { ...w, minimized: true } : w)),
      focusedId: focusedId === id ? topmost(windows, id) : focusedId,
    })),

  toggleMaximize: (id) =>
    set(({ windows }) => ({
      windows: windows.map((w) => (w.id === id ? { ...w, maximized: !w.maximized, snap: null } : w)),
    })),

  tile: (id, to) =>
    set(({ windows }) => ({
      windows: windows.map((w) =>
        w.id === id ? { ...w, maximized: to === 'max', snap: to === 'left' || to === 'right' ? to : null } : w,
      ),
    })),

  setRect: (id, rect) =>
    set(({ windows }) => ({
      windows: windows.map((w) => (w.id === id ? { ...w, ...rect } : w)),
    })),

  restoreAll: () =>
    set(({ windows, focusedId }) => {
      const restored = windows.map((w) => ({ ...w, minimized: false }))
      return { windows: restored, focusedId: focusedId ?? topmost(restored) }
    }),

  setOverview: (overview) => set({ overview }),

  restart: () => {
    set({ windows: [], focusedId: null, booting: true, locked: true, overview: false, nextZ: 1 })
    playSound('startup')
  },

  lock: () => {
    set({ locked: true })
    playSound('lock')
  },

  unlock: () => {
    set({ locked: false })
    playSound('unlock')
  },

  sleep: () => set({ sleeping: true, locked: true, overview: false }),

  wake: () => set({ sleeping: false }),

  shutDown: () => set({ windows: [], focusedId: null, poweredOff: true, locked: true, overview: false, nextZ: 1 }),

  powerOn: () => {
    set({ poweredOff: false, booting: true })
    playSound('startup')
  },

  finishBoot: () => {
    try {
      sessionStorage.setItem(BOOT_KEY, '1')
    } catch {}
    set({ booting: false })
  },
}))
