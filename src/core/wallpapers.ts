import type { Localized } from './i18n'
import type { ResolvedTheme } from './types'

export interface Wallpaper {
  id: string
  name: Localized
  light: string
  dark: string
}

export const wallpapers = [
  {
    id: 'sunrise',
    name: { en: 'Sunrise', fr: 'Aube' },
    light:
      'radial-gradient(at 18% 12%, #ffc59a 0, transparent 55%), radial-gradient(at 85% 20%, #ff8fb8 0, transparent 50%), radial-gradient(at 40% 100%, #7b6cff 0, transparent 60%), linear-gradient(160deg, #ffd9b0, #b49cff)',
    dark: 'radial-gradient(at 18% 12%, #a3482b 0, transparent 55%), radial-gradient(at 85% 20%, #8a2457 0, transparent 50%), radial-gradient(at 40% 100%, #2b1f7a 0, transparent 60%), linear-gradient(160deg, #3a1d24, #140f33)',
  },
  {
    id: 'lagoon',
    name: { en: 'Lagoon', fr: 'Lagon' },
    light:
      'radial-gradient(at 80% 10%, #8ef0e0 0, transparent 50%), radial-gradient(at 10% 40%, #6fb8ff 0, transparent 55%), radial-gradient(at 70% 100%, #3d5afe 0, transparent 60%), linear-gradient(180deg, #c6f4ff, #5a7dff)',
    dark: 'radial-gradient(at 80% 10%, #0f6b63 0, transparent 50%), radial-gradient(at 10% 40%, #124a8a 0, transparent 55%), radial-gradient(at 70% 100%, #1a237e 0, transparent 60%), linear-gradient(180deg, #06222b, #0a0f33)',
  },
  {
    id: 'graphite',
    name: 'Graphite',
    light:
      'radial-gradient(at 25% 20%, #ffffff 0, transparent 50%), radial-gradient(at 80% 80%, #b8bcc8 0, transparent 55%), linear-gradient(150deg, #e9ebf0, #9aa0ad)',
    dark: 'radial-gradient(at 25% 20%, #4a4d55 0, transparent 50%), radial-gradient(at 80% 80%, #23252b 0, transparent 55%), linear-gradient(150deg, #2c2e33, #0d0e10)',
  },
] as const satisfies readonly Wallpaper[]

export type WallpaperId = (typeof wallpapers)[number]['id']

export const defaultWallpaperId: WallpaperId = 'sunrise'

export function getWallpaperBackground(id: WallpaperId, theme: ResolvedTheme): string {
  const wallpaper = wallpapers.find((w) => w.id === id) ?? wallpapers[0]
  return wallpaper[theme]
}
