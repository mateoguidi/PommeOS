import { Suspense, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Rnd } from 'react-rnd'
import { getApp } from '@/core/apps/registry'
import { useT } from '@/core/i18n'
import { useViewport } from '@/core/useViewport'
import { Glyph, type GlyphName } from '@/ui/Glyph'
import { MENU_BAR_HEIGHT, useDesktop, type WindowState } from './store'
import { displayRect, overviewLayout, tileTarget, type TileTarget } from './windowLayout'

interface LightProps {
  label: string
  glyph: GlyphName
  color: string
  active: boolean
  disabled?: boolean
  onClick: () => void
}

function TrafficLight({ label, glyph, color, active, disabled, onClick }: LightProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{ '--light': color } as CSSProperties}
      className={`grid size-3 place-items-center rounded-full text-black/60 ring-[0.5px] ring-black/15 transition-colors duration-150 active:brightness-75 ${
        active && !disabled ? 'bg-(--light)' : 'bg-black/15 dark:bg-white/20'
      } ${disabled ? '' : 'group-hover:bg-(--light)'}`}
    >
      {!disabled && (
        <Glyph
          name={glyph}
          strokeWidth={3}
          className="size-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        />
      )}
    </button>
  )
}

const edge = (cursor: string): CSSProperties => ({ cursor: `var(--cursor-${cursor})` })
const resizeHandleStyles = {
  top: edge('ns-resize'),
  bottom: edge('ns-resize'),
  left: edge('ew-resize'),
  right: edge('ew-resize'),
  topLeft: edge('nwse-resize'),
  bottomRight: edge('nwse-resize'),
  topRight: edge('nesw-resize'),
  bottomLeft: edge('nesw-resize'),
}

function pointerOf(e: object): { clientX: number; clientY: number } {
  return 'changedTouches' in e ? (e as TouchEvent).changedTouches[0] : (e as MouseEvent)
}

export function Window({ win }: { win: WindowState }) {
  const app = getApp(win.id)
  const focused = useDesktop((s) => s.focusedId === win.id)
  const overview = useDesktop((s) => s.overview)
  const windows = useDesktop((s) => s.windows)
  const { focus, close, minimize, toggleMaximize, tile, setRect, setOverview, open } = useDesktop.getState()
  const viewport = useViewport()
  const { t, pick } = useT()
  const [interacting, setInteracting] = useState(false)
  const [preview, setPreview] = useState<TileTarget | null>(null)

  if (!app?.component) return null
  const Content = app.component
  const resizable = app.window?.resizable !== false
  const minimal = app.window?.minimalTitlebar === true
  const rect = displayRect(win, viewport)
  const dropToDock = viewport.height - 40 - (rect.y + rect.height + MENU_BAR_HEIGHT)
  const place =
    overview && !win.minimized
      ? overviewLayout(
          windows.filter((w) => !w.minimized),
          viewport,
        ).get(win.id)
      : undefined
  const previewRect =
    preview && displayRect({ ...win, maximized: preview === 'max', snap: preview === 'max' ? null : preview }, viewport)

  return (
    <>
      <AnimatePresence>
        {previewRect && (
          <motion.div
            key="tile-preview"
            aria-hidden
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1, ...previewRect }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            className="pointer-events-none absolute rounded-xl border border-white/50 bg-white/25 shadow-[0_8px_30px_rgb(0_0_0/0.15)]"
            style={{ zIndex: win.z, left: 0, top: 0 }}
          />
        )}
      </AnimatePresence>
      <Rnd
        size={{ width: rect.width, height: rect.height }}
        position={{ x: rect.x, y: rect.y }}
        bounds="parent"
        dragHandleClassName="window-drag"
        cancel=".no-drag"
        minWidth={app.window?.minWidth}
        minHeight={app.window?.minHeight}
        enableResizing={resizable && !win.maximized && !overview}
        resizeHandleStyles={resizeHandleStyles}
        disableDragging={win.maximized || overview}
        onDragStart={() => setInteracting(true)}
        onDrag={(e) => {
          const pointer = pointerOf(e)
          if (win.snap) {
            const ratio = (pointer.clientX - rect.x) / rect.width
            setRect(win.id, { snap: null, x: Math.round(pointer.clientX - ratio * win.width), y: rect.y })
          }
          const target = resizable ? tileTarget(pointer, viewport) : null
          if (target !== preview) setPreview(target)
        }}
        onDragStop={(e, d) => {
          setInteracting(false)
          setPreview(null)
          const target = resizable ? tileTarget(pointerOf(e), viewport) : null
          if (target) return tile(win.id, target)
          setRect(win.id, { x: Math.min(d.x, Math.max(0, viewport.width - win.width)), y: d.y })
        }}
        onResizeStart={() => setInteracting(true)}
        onResizeStop={(_, __, el, ___, position) => {
          setInteracting(false)
          setRect(win.id, { width: el.offsetWidth, height: el.offsetHeight, snap: null, ...position })
        }}
        style={{ zIndex: win.z, pointerEvents: win.minimized ? 'none' : undefined, cursor: 'var(--cursor-default)' }}
        className={interacting ? 'window-interacting' : 'transition-[transform,width,height] duration-300 ease-out'}
      >
        <motion.section
          data-window-id={win.id}
          aria-label={pick(app.name)}
          aria-hidden={win.minimized || undefined}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={
            win.minimized
              ? { opacity: 0, scale: 0.15, x: 0, y: dropToDock }
              : place
                ? { opacity: 1, scale: place.scale, x: place.dx, y: place.dy }
                : { opacity: 1, scale: 1, x: 0, y: 0 }
          }
          exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          style={{ originY: 1 }}
          onPointerDownCapture={() => focus(win.id)}
          className={`relative flex h-full flex-col overflow-hidden rounded-xl bg-surface ring-[0.5px] ring-black/20 dark:ring-white/20 ${
            focused ? 'shadow-[0_22px_70px_rgb(0_0_0/0.4)]' : 'shadow-[0_8px_30px_rgb(0_0_0/0.22)]'
          }`}
        >
          <header
            className={`window-drag relative flex h-9 shrink-0 items-center bg-titlebar px-3 ${minimal ? '' : 'border-b border-separator'}`}
            onDoubleClick={() => resizable && toggleMaximize(win.id)}
          >
            <div className="no-drag group flex gap-2" onDoubleClick={(e) => e.stopPropagation()}>
              <TrafficLight
                label={t('window.close')}
                glyph="close"
                color="#ff5f57"
                active={focused}
                onClick={() => close(win.id)}
              />
              <TrafficLight
                label={t('window.minimize')}
                glyph="minus"
                color="#febc2e"
                active={focused}
                onClick={() => minimize(win.id)}
              />
              <TrafficLight
                label={win.maximized ? t('window.restore') : t('window.zoom')}
                glyph="expand"
                color="#28c840"
                active={focused}
                disabled={!resizable}
                onClick={() => toggleMaximize(win.id)}
              />
            </div>
            {!minimal && (
              <h2
                className={`pointer-events-none absolute inset-x-24 truncate text-center text-[13px] font-semibold ${
                  focused ? 'text-label' : 'text-label-secondary'
                }`}
              >
                {pick(app.name)}
              </h2>
            )}
          </header>
          <div className="min-h-0 flex-1" inert={overview}>
            <Suspense fallback={<div className="h-full bg-surface" />}>
              <Content />
            </Suspense>
          </div>
          {overview && (
            <button
              type="button"
              aria-label={pick(app.name)}
              onClick={() => {
                setOverview(false)
                open(win.id)
              }}
              className="absolute inset-0 z-10 rounded-xl ring-accent outline-none hover:ring-[10px] focus-visible:ring-[10px]"
            />
          )}
        </motion.section>
      </Rnd>
    </>
  )
}
