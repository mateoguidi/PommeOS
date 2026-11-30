import { useDevice } from '@/core/device'
import { useApplyLanguage } from '@/core/i18n'
import { useApplyTheme } from '@/core/theme'
import { lazy, Suspense } from 'react'

const MacShell = lazy(() => import('@/shells/macos/MacShell'))
const IOSShell = lazy(() => import('@/shells/ios/IOSShell'))

export default function App() {
  useApplyTheme()
  useApplyLanguage()
  const os = useDevice()

  return <Suspense fallback={<div className="h-dvh bg-black" />}>{os === 'ios' ? <IOSShell /> : <MacShell />}</Suspense>
}
