import { useEffect } from 'react'
import { motion } from 'motion/react'
import { useT } from '@/core/i18n'
import { PowerButton } from './PowerButton'
import { useDesktop } from './store'

export function SleepScreen() {
  const wake = useDesktop((s) => s.wake)
  const { t } = useT()

  useEffect(() => {
    window.addEventListener('keydown', wake)
    return () => window.removeEventListener('keydown', wake)
  }, [wake])

  return (
    <motion.div
      role="status"
      aria-label={t('sleep.label')}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.6 } }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      onPointerDown={wake}
      className="absolute inset-0 z-50 cursor-none bg-black"
    />
  )
}

export function OffScreen() {
  const powerOn = useDesktop((s) => s.powerOn)
  const { t } = useT()

  return (
    <motion.section
      aria-label={t('power.off')}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.8, delay: 0.2 } }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      className="absolute inset-0 z-50 grid place-items-center bg-black text-white"
    >
      <PowerButton label={t('power.on')} onPowered={powerOn} autoFocus />
    </motion.section>
  )
}
