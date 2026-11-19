import { create } from 'zustand'

interface SpotlightState {
  open: boolean
  setOpen: (open: boolean) => void
  toggle: () => void
}

export const useSpotlight = create<SpotlightState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  toggle: () => set(({ open }) => ({ open: !open })),
}))
