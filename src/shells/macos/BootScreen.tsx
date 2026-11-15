import { motion } from 'motion/react'
import { useT } from '@/core/i18n'
import { Glyph } from '@/ui/Glyph'
import { useDesktop } from './store'

export function BootScreen() {
  const finishBoot = useDesktop((s) => s.finishBoot)
  const { t } = useT()

  return (
    <motion.div
      role="status"
      aria-label={t('boot.starting')}
      onClick={finishBoot}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
      className="absolute inset-0 z-50 grid cursor-none place-items-center bg-black"
    >
      <div className="flex flex-col items-center gap-16">
        <Glyph name="apple" fill="currentColor" stroke="none" className="size-20 text-white" />
        <div className="h-[5px] w-44 overflow-hidden rounded-full bg-white/25">
          <motion.div
            className="h-full rounded-full bg-white"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.8, ease: [0.45, 0, 0.2, 1] }}
            onAnimationComplete={finishBoot}
          />
        </div>
      </div>
    </motion.div>
  )
}
