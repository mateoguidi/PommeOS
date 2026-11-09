import { useDevice } from '@/core/device'
import { useApplyLanguage } from '@/core/i18n'
import { useApplyTheme } from '@/core/theme'
import { Wallpaper } from '@/ui/Wallpaper'

export default function App() {
  useApplyTheme()
  useApplyLanguage()
  const os = useDevice()

  return (
    <main className="relative isolate grid h-dvh place-items-center text-white">
      <Wallpaper />
      <h1 className="text-2xl font-semibold drop-shadow">PommeOS · {os === 'ios' ? 'iOS' : 'macOS'}</h1>
    </main>
  )
}
