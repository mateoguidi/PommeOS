import { useDevice } from '@/core/device'
import { useApplyLanguage } from '@/core/i18n'
import { useApplyTheme } from '@/core/theme'
import { lazy, Suspense } from 'react'

const MacShell = lazy(() => import('@/shells/macos/MacShell'))

export default function App() {
  useApplyTheme()
  useApplyLanguage()
  const os = useDevice()

  if (os === 'ios') {
    return <div className="grid h-dvh place-items-center bg-black text-white">The iOS version is coming soon.</div>
  }

  return (
    <Suspense fallback={<div className="h-dvh bg-black" />}>
      <MacShell />
    </Suspense>
  )
}
