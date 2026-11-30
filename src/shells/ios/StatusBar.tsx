import { useRef } from 'react'
import { motion } from 'motion/react'
import { useT } from '@/core/i18n'
import { useBattery } from '@/core/useBattery'
import { useClock } from '@/core/useClock'
import { Glyph } from '@/ui/Glyph'
import { usePhone } from './store'

type Pan = { offset: { y: number }; velocity: { y: number } }

interface StatusBarProps {
  overApp: boolean
  showTime: boolean
  onPull?: { start: () => void; move: (pan: Pan) => void; end: (pan: Pan) => void }
}

export function StatusBar({ overApp, showTime, onPull }: StatusBarProps) {
  const now = useClock()
  const controlCenter = usePhone((s) => s.controlCenter)
  const setControlCenter = usePhone((s) => s.setControlCenter)
  const toggles = usePhone((s) => s.toggles)
  const battery = useBattery()
  const level = battery && battery !== 'unsupported' ? Math.round(battery.level * 100) : 100
  const panned = useRef(false)
  const { t, locale } = useT()
  const time = now.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 z-50 flex h-(--status-bar-height) items-end justify-between px-8 pb-2 text-[15px] font-semibold transition-colors ${
        overApp ? 'text-label' : 'text-white'
      }`}
    >
      <motion.time
        dateTime={now.toISOString()}
        onPanStart={onPull?.start}
        onPan={(_, info) => onPull?.move(info)}
        onPanEnd={(_, info) => onPull?.end(info)}
        className={`-my-3 -ml-4 py-3 pr-6 pl-4 ${onPull ? 'pointer-events-auto touch-none' : ''} ${showTime ? '' : 'invisible'}`}
      >
        {controlCenter ? 'PommeOS' : time}
      </motion.time>
      <motion.button
        type="button"
        aria-label={controlCenter ? t('ios.closeControlCenter') : t('ios.openControlCenter')}
        aria-expanded={controlCenter}
        onPointerDown={() => (panned.current = false)}
        onPanStart={() => (panned.current = true)}
        onPanEnd={(_, info) => {
          if (info.offset.y > 30) setControlCenter(true)
        }}
        onClick={() => !panned.current && setControlCenter(!controlCenter)}
        className="pointer-events-auto -m-2 flex touch-none items-center gap-1.5 p-2"
      >
        {toggles.airplane ? (
          <Glyph name="airplane" className="size-4" />
        ) : (
          toggles.cellular && <Glyph name="signal" className="size-4" />
        )}
        {toggles.wifi && <Glyph name="wifi" className="size-4" />}
        {controlCenter && <span className="text-[13px] tabular-nums">{level} %</span>}
        <Glyph name="battery" className="size-6" />
      </motion.button>
    </div>
  )
}
