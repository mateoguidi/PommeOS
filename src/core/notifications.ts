import { create } from 'zustand'
import type { AppId } from './apps/registry'
import { playSound } from './sounds'

export interface Notification {
  id: number
  appId: AppId
  title: string
  body?: string
  at: number
}

interface NotificationsState {
  list: Notification[]
  enabled: boolean
  focus: boolean
  setFocus: (focus: boolean) => void
  bannerId: number | null
  notify: (n: Omit<Notification, 'id' | 'at'>) => void
  dismissBanner: () => void
  remove: (id: number) => void
  clear: () => void
}

let nextId = 1

export const useNotifications = create<NotificationsState>()((set) => ({
  list: [],
  enabled: false,
  focus: false,
  setFocus: (focus) => set({ focus, bannerId: focus ? null : useNotifications.getState().bannerId }),
  bannerId: null,
  notify: (n) => {
    const { enabled, focus } = useNotifications.getState()
    if (!enabled) return
    const notification = { ...n, id: nextId++, at: Date.now() }
    set(({ list, bannerId }) => ({
      list: [notification, ...list].slice(0, 20),
      bannerId: focus ? bannerId : notification.id,
    }))
    if (!focus) playSound('notification')
  },
  dismissBanner: () => set({ bannerId: null }),
  remove: (id) =>
    set(({ list, bannerId }) => ({
      list: list.filter((n) => n.id !== id),
      bannerId: bannerId === id ? null : bannerId,
    })),
  clear: () => set({ list: [], bannerId: null }),
}))

export const notify = (n: Omit<Notification, 'id' | 'at'>) => useNotifications.getState().notify(n)
