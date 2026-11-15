import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { useClock } from '@/core/useClock'
import { Avatar } from '@/ui/Avatar'
import { Wallpaper } from '@/ui/Wallpaper'
import { PowerButton } from './PowerButton'
import { useDesktop } from './store'

export function LockScreen({ active }: { active: boolean }) {
  const unlock = useDesktop((s) => s.unlock)
  const now = useClock()
  const { t, locale } = useT()
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (active) ref.current?.focus({ preventScroll: true })
  }, [active])

  const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const time = now.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')

  return (
    <motion.section
      ref={ref}
      tabIndex={-1}
      aria-label={t('lock.label')}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.45, ease: [0.32, 0.72, 0, 1] } }}
      className="absolute inset-0 isolate z-40 flex flex-col items-center text-white outline-none select-none"
    >
      <Wallpaper />
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/20" />

      <header className="mt-[9vh] flex flex-col items-center drop-shadow-[0_1px_8px_rgb(0_0_0/0.25)]">
        <p className="text-2xl font-semibold capitalize opacity-90">{date}</p>
        <time dateTime={now.toISOString()} className="text-[7.5rem] leading-none font-bold tracking-tight tabular-nums">
          {time}
        </time>
      </header>

      <footer className="mt-auto mb-[8vh] flex flex-col items-center gap-3">
        <Avatar className="size-16 text-2xl shadow-[0_4px_16px_rgb(0_0_0/0.25)] ring-2 ring-white/30" />
        <p className="text-[15px] font-semibold drop-shadow">{profile.name}</p>
        <PowerButton label={t('lock.unlock')} onPowered={unlock} className="mt-2" />
      </footer>
    </motion.section>
  )
}
