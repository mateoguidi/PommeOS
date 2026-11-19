import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { MonthGrid } from '@/apps/calendar/MonthGrid'
import { addMonths, startOfMonth } from '@/apps/calendar/dates'
import { useT } from '@/core/i18n'
import { useBattery, type BatteryInfo } from '@/core/useBattery'
import { useClock } from '@/core/useClock'
import { Glyph } from '@/ui/Glyph'
import { useSpotlight } from './spotlight'
import { useDesktop } from './store'

type NavigatorWithExtras = Navigator & {
  connection?: EventTarget & { effectiveType?: string; downlink?: number; rtt?: number }
}
const nav = navigator as NavigatorWithExtras

const readNetwork = () => ({
  online: navigator.onLine,
  supported: !!nav.connection,
  type: nav.connection?.effectiveType,
  downlink: nav.connection?.downlink,
  rtt: nav.connection?.rtt,
})

function useNetwork() {
  const [state, setState] = useState(readNetwork)
  useEffect(() => {
    const update = () => setState(readNetwork())
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    nav.connection?.addEventListener('change', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
      nav.connection?.removeEventListener('change', update)
    }
  }, [])
  return state
}

const duration = (seconds: number) =>
  `${Math.floor(seconds / 3600)}:${String(Math.round((seconds % 3600) / 60)).padStart(2, '0')}`

function BatteryIcon({ info }: { info: BatteryInfo | 'unsupported' | null }) {
  const level = info && info !== 'unsupported' ? info.level : 0.7
  const charging = info && info !== 'unsupported' ? info.charging : false
  const low = level <= 0.2 && !charging
  return (
    <svg viewBox="0 0 26 14" className="h-[13px] w-[25px]" aria-hidden>
      <rect
        x="0.75"
        y="0.75"
        width="21.5"
        height="12.5"
        rx="3.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <path d="M24 5v4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <rect
        x="2.75"
        y="2.75"
        width={Math.max(1.5, 17.5 * level)}
        height="8.5"
        rx="2"
        fill={low ? '#ff3b30' : 'currentColor'}
      />
      {charging && (
        <path d="M12.5 1.5 8 8h3.5l-1 4.5L15 6h-3.5z" fill="currentColor" stroke="var(--glass-bg)" strokeWidth="0.75" />
      )}
    </svg>
  )
}

function Panel({ label, children, width = 'w-64' }: { label: string; children: ReactNode; width?: string }) {
  return (
    <motion.div
      role="dialog"
      aria-label={label}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      className={`glass absolute top-full right-0 z-40 [--glass-bg:var(--menu-bg)] mt-1.5 ${width} rounded-xl p-3 text-[13px] text-label shadow-[0_10px_30px_rgb(0_0_0/0.25)]`}
    >
      {children}
    </motion.div>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-0.5">
      <span className="text-label-secondary">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function BatteryPanel({ info }: { info: BatteryInfo | 'unsupported' | null }) {
  const { t, locale } = useT()
  if (!info || info === 'unsupported') {
    return (
      <Panel label={t('battery.title')}>
        <p className="font-semibold">{t('battery.title')}</p>
        <p className="mt-1 text-label-secondary">{t('battery.unavailable')}</p>
      </Panel>
    )
  }
  const percent = new Intl.NumberFormat(locale, { style: 'percent' }).format(info.level)
  const time =
    info.charging && info.level >= 1
      ? t('battery.full')
      : info.charging && Number.isFinite(info.chargingTime) && info.chargingTime > 0
        ? t('battery.untilFull', { time: duration(info.chargingTime) })
        : !info.charging && Number.isFinite(info.dischargingTime)
          ? t('battery.remaining', { time: duration(info.dischargingTime) })
          : null
  return (
    <Panel label={t('battery.title')}>
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">{t('battery.title')}</p>
        <p className="font-semibold tabular-nums">{percent}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
        <div
          className={`h-full rounded-full ${info.level <= 0.2 && !info.charging ? 'bg-[#ff3b30]' : 'bg-[#34c759]'}`}
          style={{ width: `${info.level * 100}%` }}
        />
      </div>
      <p className="mt-2 text-label-secondary">
        {t('battery.source', { source: info.charging ? t('battery.adapter') : t('battery.battery') })}
      </p>
      {time && <p className="text-label-secondary">{time}</p>}
    </Panel>
  )
}

function WifiPanel({ network }: { network: ReturnType<typeof readNetwork> }) {
  const { t } = useT()
  return (
    <Panel label={t('wifi.title')}>
      <div className="flex items-center justify-between">
        <p className="font-semibold">{t('wifi.title')}</p>
        <p className="flex items-center gap-1.5 text-label-secondary">
          <span
            aria-hidden
            className={`size-2 rounded-full ${network.online ? 'bg-[#34c759]' : 'bg-black/25 dark:bg-white/30'}`}
          />
          {network.online ? t('wifi.connected') : t('wifi.offline')}
        </p>
      </div>
      {network.online && network.supported ? (
        <div className="mt-2 border-t border-separator pt-2">
          {network.type && <Row label={t('wifi.network')} value={network.type.toUpperCase()} />}
          {network.downlink !== undefined && <Row label={t('wifi.speed')} value={`~${network.downlink} Mb/s`} />}
          {network.rtt !== undefined && <Row label={t('wifi.latency')} value={`${network.rtt} ms`} />}
        </div>
      ) : (
        network.online && <p className="mt-2 text-label-secondary">{t('wifi.limited')}</p>
      )}
    </Panel>
  )
}

function CalendarPanel({ onClose }: { onClose: () => void }) {
  const { t, locale } = useT()
  const open = useDesktop((s) => s.open)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const nav = (delta: number, label: string, glyph: 'back' | 'forward') => (
    <button
      type="button"
      aria-label={label}
      onClick={() => setMonth((m) => addMonths(m, delta))}
      className="grid size-6 place-items-center rounded-md text-label-secondary hover:bg-black/5 dark:hover:bg-white/10"
    >
      <Glyph name={glyph} className="size-3.5" />
    </button>
  )

  return (
    <Panel label={t('calendar.open')} width="w-60">
      <div className="mb-2 flex items-center">
        <p className="flex-1 font-semibold capitalize">
          {month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
        </p>
        {nav(-1, t('calendar.previous'), 'back')}
        {nav(1, t('calendar.next'), 'forward')}
      </div>
      <MonthGrid month={month} compact />
      <button
        type="button"
        onClick={() => {
          onClose()
          open('calendar')
        }}
        className="mt-2 w-full rounded-md px-2 py-1 text-left transition-colors duration-100 hover:bg-accent hover:text-white"
      >
        {t('calendar.open')}
      </button>
    </Panel>
  )
}

type Open = 'battery' | 'wifi' | 'calendar' | null

const buttonClass =
  'flex h-full items-center rounded-[5px] px-1.5 transition-colors duration-100 aria-expanded:bg-black/10 dark:aria-expanded:bg-white/15'

export function StatusMenus() {
  const [openMenu, setOpenMenu] = useState<Open>(null)
  const ref = useRef<HTMLDivElement>(null)
  const battery = useBattery()
  const network = useNetwork()
  const now = useClock()
  const { t, locale } = useT()
  const spotlightOpen = useSpotlight((s) => s.open)
  const toggleSpotlight = useSpotlight((s) => s.toggle)
  const toggle = (menu: Exclude<Open, null>) => setOpenMenu((current) => (current === menu ? null : menu))

  useEffect(() => {
    if (!openMenu) return
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpenMenu(null)
    }
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpenMenu(null)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openMenu])

  const clock = now
    .toLocaleString(locale, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    .replace(/,/g, '')
  const longDate = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div ref={ref} className="flex h-full items-center gap-1">
      <div className="relative h-full">
        <button
          type="button"
          aria-label={t('battery.title')}
          aria-expanded={openMenu === 'battery'}
          onClick={() => toggle('battery')}
          className={buttonClass}
        >
          <BatteryIcon info={battery} />
        </button>
        {openMenu === 'battery' && <BatteryPanel info={battery} />}
      </div>
      <div className="relative h-full">
        <button
          type="button"
          aria-label={t('wifi.title')}
          aria-expanded={openMenu === 'wifi'}
          onClick={() => toggle('wifi')}
          className={buttonClass}
        >
          <Glyph name="wifi" className={`size-4 ${network.online ? '' : 'opacity-35'}`} />
        </button>
        {openMenu === 'wifi' && <WifiPanel network={network} />}
      </div>
      <button
        type="button"
        aria-label={t('spotlight.label')}
        aria-expanded={spotlightOpen}
        title={`${t('spotlight.label')} (⌘K)`}
        onClick={() => {
          setOpenMenu(null)
          toggleSpotlight()
        }}
        className={buttonClass}
      >
        <Glyph name="search" strokeWidth={2.2} className="size-[15px]" />
      </button>
      <div className="relative h-full">
        <button
          type="button"
          aria-label={t('menu.calendar', { date: longDate })}
          aria-expanded={openMenu === 'calendar'}
          onClick={() => toggle('calendar')}
          className={buttonClass}
        >
          <time dateTime={now.toISOString()}>{clock}</time>
        </button>
        {openMenu === 'calendar' && <CalendarPanel onClose={() => setOpenMenu(null)} />}
      </div>
    </div>
  )
}
