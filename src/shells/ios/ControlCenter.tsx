import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { motion } from 'motion/react'
import { languages, useT } from '@/core/i18n'
import { useNotifications } from '@/core/notifications'
import { useSettings } from '@/core/store/settings'
import { useResolvedTheme } from '@/core/theme'
import { wallpapers } from '@/core/wallpapers'
import { Glyph, type GlyphName } from '@/ui/Glyph'
import { usePhone, type Toggle } from './store'

const platter = 'rounded-[1.35rem] bg-white/[0.16]'

function Radio({
  label,
  glyph,
  on,
  color,
  onClick,
}: {
  label: string
  glyph: GlyphName
  on: boolean
  color: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      className="grid aspect-square w-[78%] place-items-center justify-self-center rounded-full text-white transition-[background-color,transform] duration-150 active:scale-90"
      style={{ background: on ? color : 'rgb(255 255 255 / 0.25)' }}
    >
      <Glyph name={glyph} className="size-[46%]" strokeWidth={2.2} />
    </button>
  )
}

function Control({
  label,
  glyph,
  on,
  onColor = '#000',
  onClick,
  className = '',
}: {
  label: string
  glyph: GlyphName
  on?: boolean
  onColor?: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      className={`${platter} grid place-items-center text-white transition-[background-color,transform] duration-150 active:scale-95 aria-pressed:bg-white ${className}`}
      style={on ? { color: onColor } : undefined}
    >
      <Glyph name={glyph} className="size-[38%]" strokeWidth={2} />
    </button>
  )
}

function Slider({
  label,
  glyph,
  value,
  onChange,
}: {
  label: string
  glyph: GlyphName
  value: number
  onChange: (value: number) => void
}) {
  const drag = useRef<{ y: number; value: number } | null>(null)
  const percent = Math.round(value * 100)

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        e.stopPropagation()
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { y: e.clientY, value }
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        if (!drag.current) return
        const height = e.currentTarget.getBoundingClientRect().height
        onChange(Math.min(1, Math.max(0, drag.current.value - (e.clientY - drag.current.y) / height)))
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e: KeyboardEvent) => {
        const step = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1 }[e.key]
        if (step === undefined) return
        e.preventDefault()
        onChange(Math.min(1, Math.max(0, value + step)))
      }}
      className={`${platter} relative row-span-2 touch-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-white`}
    >
      <span aria-hidden className="absolute inset-x-0 bottom-0 bg-white" style={{ height: `${percent}%` }} />
      <Glyph
        name={glyph}
        strokeWidth={2.2}
        className={`absolute bottom-[12%] left-1/2 size-[38%] -translate-x-1/2 transition-colors ${
          value > 0.22 ? 'text-[#8e8e93]' : 'text-white'
        }`}
      />
    </div>
  )
}

export function ControlCenter() {
  const setControlCenter = usePhone((s) => s.setControlCenter)
  const toggles = usePhone((s) => s.toggles)
  const brightness = usePhone((s) => s.brightness)
  const { lock, launch, setToggle, setBrightness } = usePhone.getState()
  const focus = useNotifications((s) => s.focus)
  const { wallpaperId, language, volume, setTheme, setWallpaper, setOSOverride, setLanguage, setVolume } = useSettings()
  const { t, pick } = useT()
  const theme = useResolvedTheme()
  const close = () => setControlCenter(false)
  const flip = (toggle: Toggle) => setToggle(toggle, !toggles[toggle])

  const nextLanguage = languages[(languages.findIndex((l) => l.value === language) + 1) % languages.length]
  const index = wallpapers.findIndex((w) => w.id === wallpaperId)
  const nextWallpaper = wallpapers[(index + 1) % wallpapers.length]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-40"
    >
      <button
        type="button"
        aria-label={t('ios.closeControlCenter')}
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 bg-black/40 backdrop-blur-2xl"
      />
      <motion.section
        role="dialog"
        aria-label={t('ios.controlCenter')}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.6, bottom: 0.1 }}
        onDragEnd={(_, info) => {
          if (info.offset.y < -60 || info.velocity.y < -500) close()
        }}
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.85 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        style={{ originX: 1, originY: 0 }}
        className="relative mx-auto max-w-[23rem] touch-none px-6 pt-[calc(var(--status-bar-height)+1.25rem)]"
      >
        <div className="@container">
          <div className="grid auto-rows-[calc((100cqw-3*0.875rem)/4)] grid-cols-4 gap-3.5">
            <div className={`${platter} col-span-2 row-span-2 grid grid-cols-2 grid-rows-2 place-items-center p-[7%]`}>
              <Radio
                label={t('ios.airplane')}
                glyph="airplane"
                color="#ff9f0a"
                on={toggles.airplane}
                onClick={() => flip('airplane')}
              />
              <Radio
                label={t('ios.cellular')}
                glyph="antenna"
                color="#30d158"
                on={toggles.cellular}
                onClick={() => flip('cellular')}
              />
              <Radio label="Wi-Fi" glyph="wifi" color="#0a84ff" on={toggles.wifi} onClick={() => flip('wifi')} />
              <Radio
                label="Bluetooth"
                glyph="bluetooth"
                color="#0a84ff"
                on={toggles.bluetooth}
                onClick={() => flip('bluetooth')}
              />
            </div>

            <div className={`${platter} col-span-2 row-span-2 flex flex-col justify-between p-4 text-white`}>
              <p className="text-[15px] font-semibold">{t('ios.notPlaying')}</p>
              <div className="flex items-center justify-around opacity-40" aria-hidden>
                <Glyph name="previous" className="size-6" stroke="none" />
                <Glyph name="play" className="size-7" stroke="none" />
                <Glyph name="next" className="size-6" stroke="none" />
              </div>
            </div>

            <Control
              label={t('ios.rotationLock')}
              glyph="rotationLock"
              on={toggles.rotationLock}
              onColor="#ff3b30"
              onClick={() => flip('rotationLock')}
            />
            <Control label={t('ios.switchToMac')} glyph="mirroring" onClick={() => setOSOverride('macos')} />
            <Slider label={t('ios.brightness')} glyph="sun" value={brightness} onChange={setBrightness} />
            <Slider label={t('ios.volume')} glyph="speaker" value={volume} onChange={setVolume} />

            <button
              type="button"
              aria-pressed={focus}
              onClick={() => useNotifications.getState().setFocus(!focus)}
              className={`${platter} col-span-2 flex items-center gap-2.5 px-3 text-left text-white transition-transform duration-150 active:scale-95`}
            >
              <span
                className="grid aspect-square h-[62%] shrink-0 place-items-center rounded-full transition-colors"
                style={{ background: focus ? '#5e5ce6' : 'rgb(255 255 255 / 0.25)' }}
              >
                <Glyph name="moon" className="size-[52%]" fill="currentColor" stroke="none" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[14px] font-semibold">
                  {focus ? t('ios.doNotDisturb') : t('ios.focus')}
                </span>
                {focus && <span className="block text-[12px] opacity-70">{t('common.on')}</span>}
              </span>
            </button>

            <Control
              label={t('ios.flashlight')}
              glyph="flashlight"
              on={toggles.flashlight}
              onClick={() => flip('flashlight')}
            />
            <Control
              label={t('ios.darkMode')}
              glyph="contrast"
              on={theme === 'dark'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            />
            <Control label={t('ios.calculator')} glyph="calculator" onClick={() => launch('calculator')} />
            <Control
              label={`${t('ios.language')}: ${languages.find((l) => l.value === language)?.label}`}
              glyph="globe"
              onClick={() => setLanguage(nextLanguage.value)}
            />
            <Control
              label={`${t('ios.wallpaper')}: ${wallpapers[index] ? pick(wallpapers[index].name) : ''}`}
              glyph="image"
              onClick={() => setWallpaper(nextWallpaper.id)}
            />
            <Control label={t('ios.lock')} glyph="lock" onClick={lock} />
          </div>
        </div>
      </motion.section>
      <motion.button
        type="button"
        aria-label={t('ios.closeControlCenter')}
        onPanEnd={(_, info) => {
          if (info.offset.y < -30 || info.velocity.y < -300) close()
        }}
        onClick={close}
        className="absolute inset-x-0 bottom-0 mx-auto flex h-8 w-44 touch-none items-end justify-center pb-[max(env(safe-area-inset-bottom),0.5rem)]"
      >
        <span className="h-[5px] w-[134px] rounded-full bg-white" />
      </motion.button>
    </motion.div>
  )
}
