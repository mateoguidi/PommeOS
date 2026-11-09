import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultWallpaperId, type WallpaperId } from '../wallpapers'
import type { Language, OSOverride, ThemePreference } from '../types'

interface SettingsState {
  theme: ThemePreference
  wallpaperId: WallpaperId
  osOverride: OSOverride
  language: Language
  sounds: boolean
  volume: number
  setTheme: (theme: ThemePreference) => void
  setWallpaper: (wallpaperId: WallpaperId) => void
  setOSOverride: (osOverride: OSOverride) => void
  setLanguage: (language: Language) => void
  setSounds: (sounds: boolean) => void
  setVolume: (volume: number) => void
}

const browserLanguage = (): Language => (navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en')

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'light',
      wallpaperId: defaultWallpaperId,
      osOverride: 'auto',
      language: browserLanguage(),
      sounds: true,
      volume: 0.8,
      setTheme: (theme) => set({ theme }),
      setWallpaper: (wallpaperId) => set({ wallpaperId }),
      setOSOverride: (osOverride) => set({ osOverride }),
      setLanguage: (language) => set({ language }),
      setSounds: (sounds) => set({ sounds }),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
    }),
    {
      name: 'pommeos:settings',
      version: 2,
      migrate: (persisted, version) => {
        const state = persisted as SettingsState
        return version < 2 && state.theme === 'auto' ? { ...state, theme: 'light' } : state
      },
    },
  ),
)
