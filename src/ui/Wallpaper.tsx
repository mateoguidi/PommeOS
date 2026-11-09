import { useSettings } from '@/core/store/settings'
import { useResolvedTheme } from '@/core/theme'
import { getWallpaperBackground } from '@/core/wallpapers'

export function Wallpaper() {
  const wallpaperId = useSettings((s) => s.wallpaperId)
  const theme = useResolvedTheme()
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 transition-[background] duration-700"
      style={{ background: getWallpaperBackground(wallpaperId, theme) }}
    />
  )
}
