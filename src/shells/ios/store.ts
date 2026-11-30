import { create } from 'zustand'
import { getApp, type AppId } from '@/core/apps/registry'
import { openUrl } from '@/core/links'
import { playSound } from '@/core/sounds'

export const coverSpring = { type: 'spring', stiffness: 320, damping: 38 } as const

export interface IconRect {
  x: number
  y: number
  width: number
  height: number
}

export type Toggle = 'airplane' | 'cellular' | 'wifi' | 'bluetooth' | 'rotationLock' | 'flashlight'

interface PhoneState {
  locked: boolean
  openId: AppId | null
  origin: IconRect | null
  controlCenter: boolean
  toggles: Record<Toggle, boolean>
  brightness: number
  setToggle: (toggle: Toggle, on: boolean) => void
  setBrightness: (brightness: number) => void
  recent: AppId[]
  switcher: boolean
  launch: (id: AppId, origin?: IconRect) => void
  goHome: () => void
  setSwitcher: (open: boolean) => void
  closeApp: (id: AppId) => void
  lock: () => void
  unlock: () => void
  setControlCenter: (open: boolean) => void
}

export const usePhone = create<PhoneState>()((set) => ({
  locked: true,
  openId: null,
  origin: null,
  controlCenter: false,
  recent: [],
  switcher: false,
  toggles: { airplane: false, cellular: true, wifi: true, bluetooth: true, rotationLock: false, flashlight: false },
  brightness: 1,

  setToggle: (toggle, on) =>
    set(({ toggles }) => ({
      toggles:
        toggle === 'airplane'
          ? { ...toggles, airplane: on, cellular: !on, wifi: !on && toggles.wifi, bluetooth: !on && toggles.bluetooth }
          : { ...toggles, [toggle]: on, ...(toggle === 'cellular' && on ? { airplane: false } : {}) },
    })),

  setBrightness: (brightness) => set({ brightness: Math.min(1, Math.max(0.25, brightness)) }),

  launch: (id, origin) => {
    const app = getApp(id)
    if (!app) return
    if (app.href) {
      openUrl(app.href)
      return
    }
    set(({ recent }) => ({
      openId: id,
      origin: origin ?? null,
      controlCenter: false,
      switcher: false,
      recent: [id, ...recent.filter((r) => r !== id)],
    }))
  },

  goHome: () => set({ openId: null, switcher: false }),

  setSwitcher: (switcher) => set(({ recent }) => ({ switcher: switcher && recent.length > 0, controlCenter: false })),

  closeApp: (id) =>
    set(({ recent, openId, switcher }) => {
      const rest = recent.filter((r) => r !== id)
      return { recent: rest, openId: openId === id ? null : openId, switcher: switcher && rest.length > 0 }
    }),

  lock: () => {
    set({ locked: true, controlCenter: false, switcher: false })
    playSound('lock')
  },

  unlock: () => {
    set({ locked: false })
    playSound('unlock')
  },

  setControlCenter: (controlCenter) => set({ controlCenter }),
}))
