import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { getApp, type AppId } from '@/core/apps/registry'
import { useT } from '@/core/i18n'
import { motion } from 'motion/react'
import { Glyph } from '@/ui/Glyph'
import { focusItem, type MenuEntry } from '@/ui/menu'
import { MenuItems } from '@/ui/MenuItems'
import { useDesktop } from './store'

interface MenuDefinition {
  id: string
  label: ReactNode
  ariaLabel?: string
  bold?: boolean
  items: MenuEntry[]
}

function useMenus(): MenuDefinition[] {
  const windows = useDesktop((s) => s.windows)
  const focusedId = useDesktop((s) => s.focusedId)
  const overview = useDesktop((s) => s.overview)
  const { open, close, minimize, toggleMaximize, tile, setOverview, restoreAll } = useDesktop.getState()

  const focusedApp = focusedId ? getApp(focusedId) : undefined
  const focusedWindow = windows.find((w) => w.id === focusedId)
  const canZoom = !!focusedApp && focusedApp.window?.resizable !== false

  const withFocused = (action: (id: AppId) => void) => () => focusedId && action(focusedId)
  const { t, pick } = useT()
  const appName = focusedApp ? pick(focusedApp.name) : ''

  return [
    {
      id: 'site',
      label: <Glyph name="apple" className="size-3.5" fill="currentColor" stroke="none" />,
      ariaLabel: t('menu.site'),
      items: [{ label: t('menu.aboutSite'), onSelect: () => open('about') }],
    },
    {
      id: 'app',
      label: focusedApp ? appName : t('menu.desktop'),
      bold: true,
      items: focusedApp
        ? [
            {
              label: t('menu.hideApp', { app: appName }),
              onSelect: withFocused(minimize),
            },
            { label: t('menu.quitApp', { app: appName }), onSelect: withFocused(close) },
          ]
        : [{ label: t('menu.aboutSite'), onSelect: () => open('about') }],
    },
    {
      id: 'file',
      label: t('menu.file'),
      items: [
        {
          label: t('menu.closeWindow'),
          disabled: !focusedApp,
          onSelect: withFocused(close),
        },
      ],
    },
    {
      id: 'view',
      label: t('menu.view'),
      items: [
        {
          label: focusedWindow?.maximized ? t('menu.exitFullScreen') : t('menu.enterFullScreen'),
          disabled: !canZoom,
          onSelect: withFocused(toggleMaximize),
        },
      ],
    },
    {
      id: 'window',
      label: t('menu.window'),
      items: [
        {
          label: t('menu.minimize'),
          disabled: !focusedApp,
          onSelect: withFocused(minimize),
        },
        { label: t('menu.zoom'), disabled: !canZoom, onSelect: withFocused(toggleMaximize) },
        'separator',
        {
          label: t('menu.tileLeft'),
          disabled: !canZoom,
          onSelect: withFocused((id) => tile(id, 'left')),
        },
        {
          label: t('menu.tileRight'),
          disabled: !canZoom,
          onSelect: withFocused((id) => tile(id, 'right')),
        },
        'separator',
        { label: t('menu.missionControl'), onSelect: () => setOverview(!overview) },
        { label: t('menu.bringAllToFront'), disabled: windows.length === 0, onSelect: restoreAll },
        ...(windows.length > 0 ? (['separator'] as const) : []),
        ...windows.map((w) => ({
          label: pick(getApp(w.id)?.name ?? w.id),
          checked: w.id === focusedId,
          onSelect: () => open(w.id),
        })),
      ],
    },
  ]
}

function MenuPopup({ menu, onClose }: { menu: MenuDefinition; onClose: () => void }) {
  return (
    <motion.ul
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      role="menu"
      aria-label={menu.ariaLabel ?? String(menu.label)}
      className="glass absolute top-full left-0 mt-0.5 [--glass-bg:var(--menu-bg)] min-w-56 rounded-lg p-1 shadow-[0_10px_30px_rgb(0_0_0/0.25)]"
    >
      <MenuItems items={menu.items} onClose={onClose} />
    </motion.ul>
  )
}

export function MenuBar() {
  const { t } = useT()
  const menus = useMenus()
  const [openId, setOpenId] = useState<string | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openId) return
    const onPointerDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpenId(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [openId])

  const moveMenu = (direction: 1 | -1) => {
    const index = menus.findIndex((m) => m.id === openId)
    const next = menus[(index + direction + menus.length) % menus.length]
    setOpenId(next.id)
    barRef.current?.querySelector<HTMLElement>(`[data-menu="${next.id}"]`)?.focus()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!openId) return
    const popup = barRef.current?.querySelector<HTMLElement>('[role="menu"]') ?? null
    const keys: Record<string, () => void> = {
      Escape: () => {
        barRef.current?.querySelector<HTMLElement>(`[data-menu="${openId}"]`)?.focus()
        setOpenId(null)
      },
      ArrowDown: () => focusItem(popup, 1),
      ArrowUp: () => focusItem(popup, -1),
      ArrowRight: () => moveMenu(1),
      ArrowLeft: () => moveMenu(-1),
    }
    const handler = keys[e.key]
    if (handler) {
      e.preventDefault()
      handler()
    }
  }

  return (
    <header className="glass absolute inset-x-0 top-0 z-30 flex h-7 items-center justify-between border-x-0 border-t-0 px-2.5 text-[13px] text-label">
      <div
        ref={barRef}
        role="menubar"
        aria-label={t('menu.bar')}
        className="flex h-full items-center"
        onKeyDown={onKeyDown}
      >
        {menus.map((menu) => (
          <div key={menu.id} className="relative h-full">
            <button
              type="button"
              role="menuitem"
              data-menu={menu.id}
              aria-haspopup="menu"
              aria-expanded={openId === menu.id}
              aria-label={menu.ariaLabel}
              onClick={() => setOpenId(openId === menu.id ? null : menu.id)}
              onMouseEnter={() => openId && setOpenId(menu.id)}
              className={`flex h-full items-center rounded-[5px] px-2.5 transition-colors duration-100 active:bg-black/10 dark:active:bg-white/15 aria-expanded:bg-black/10 dark:aria-expanded:bg-white/15 ${
                menu.bold ? 'font-semibold' : ''
              }`}
            >
              {menu.label}
            </button>
            {openId === menu.id && <MenuPopup menu={menu} onClose={() => setOpenId(null)} />}
          </div>
        ))}
      </div>
    </header>
  )
}
