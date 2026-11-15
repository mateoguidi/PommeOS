import { create } from 'zustand'
import type { AppId } from '@/core/apps/registry'
import { useDesktop } from './store'

interface SwitcherState {
  ids: AppId[] | null
  index: number
  step: (direction: 1 | -1) => void
  select: (index: number) => void
  commit: () => void
  cancel: () => void
}

export const useSwitcher = create<SwitcherState>()((set, get) => ({
  ids: null,
  index: 0,
  step: (direction) => {
    const { ids, index } = get()
    if (ids) {
      set({ index: (index + direction + ids.length) % ids.length })
      return
    }
    const { windows, focusedId } = useDesktop.getState()
    const rank = (w: (typeof windows)[number]) => (w.id === focusedId ? 2 : w.minimized ? 0 : 1)
    const order = [...windows].sort((a, b) => rank(b) - rank(a) || b.z - a.z).map((w) => w.id)
    if (order.length === 0) return
    set({ ids: order, index: order.length > 1 ? (direction === 1 ? 1 : order.length - 1) : 0 })
  },
  select: (index) => set({ index }),
  commit: () => {
    const { ids, index } = get()
    if (!ids) return
    set({ ids: null })
    useDesktop.getState().open(ids[index])
  },
  cancel: () => set({ ids: null }),
}))
