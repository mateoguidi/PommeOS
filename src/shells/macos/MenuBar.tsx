import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { profile } from '@/content/profile'
import { getApp, type AppId } from '@/core/apps/registry'
import { languages, useT } from '@/core/i18n'
import { openUrl } from '@/core/links'
import { useSettings } from '@/core/store/settings'
import { motion } from 'motion/react'
import { Glyph } from '@/ui/Glyph'
import { focusItem, useContextMenu, type MenuEntry } from '@/ui/menu'
import { MenuItems } from '@/ui/MenuItems'
import { shortcutLabel } from './shortcuts'
import { StatusMenus } from './StatusMenus'
import { useDesktop } from './store'

interface MenuDefinition {
  id: string
  label: ReactNode
  ariaLabel?: string
  bold?: boolean
  items: MenuEntry[]
}

function switchToIOS() {
  const url = new URL(window.location.href)
  url.searchParams.delete('os')
  window.history.replaceState(null, '', url)
  useSettings.getState().setOSOverride('ios')
}

function useMenus(): MenuDefinition[] {
  const windows = useDesktop((s) => s.windows)
  const focusedId = useDesktop((s) => s.focusedId)
  const overview = useDesktop((s) => s.overview)
  const { open, close, minimize, toggleMaximize, tile, setOverview, restoreAll, restart, lock, sleep, shutDown } =
    useDesktop.getState()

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
      items: [
        { label: t('menu.aboutSite'), onSelect: () => open('about') },
        'separator',
        { label: t('menu.settings'), shortcut: shortcutLabel(','), onSelect: () => open('settings') },
        { label: t('menu.switchToIOS'), onSelect: switchToIOS },
        'separator',
        { label: t('menu.sleep'), onSelect: sleep },
        { label: t('menu.restart'), onSelect: restart },
        { label: t('menu.shutDown'), onSelect: shutDown },
        'separator',
        { label: t('menu.lockScreen'), onSelect: lock },
      ],
    },
    {
      id: 'app',
      label: focusedApp ? appName : t('menu.desktop'),
      bold: true,
      items: focusedApp
        ? [
            {
              label: t('menu.hideApp', { app: appName }),
              shortcut: shortcutLabel('H'),
              onSelect: withFocused(minimize),
            },
            { label: t('menu.quitApp', { app: appName }), shortcut: shortcutLabel('Q'), onSelect: withFocused(close) },
          ]
        : [{ label: t('menu.aboutSite'), onSelect: () => open('about') }],
    },
    {
      id: 'file',
      label: t('menu.file'),
      items: [
        {
          label: t('menu.closeWindow'),
          shortcut: shortcutLabel('W'),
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
          shortcut: shortcutLabel('F'),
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
          shortcut: shortcutLabel('M'),
          disabled: !focusedApp,
          onSelect: withFocused(minimize),
        },
        { label: t('menu.zoom'), disabled: !canZoom, onSelect: withFocused(toggleMaximize) },
        'separator',
        {
          label: t('menu.tileLeft'),
          shortcut: shortcutLabel('←'),
          disabled: !canZoom,
          onSelect: withFocused((id) => tile(id, 'left')),
        },
        {
          label: t('menu.tileRight'),
          shortcut: shortcutLabel('→'),
          disabled: !canZoom,
          onSelect: withFocused((id) => tile(id, 'right')),
        },
        'separator',
        { label: t('menu.missionControl'), shortcut: shortcutLabel('↑'), onSelect: () => setOverview(!overview) },
        { label: t('menu.bringAllToFront'), disabled: windows.length === 0, onSelect: restoreAll },
        ...(windows.length > 0 ? (['separator'] as const) : []),
        ...windows.map((w) => ({
          label: pick(getApp(w.id)?.name ?? w.id),
          checked: w.id === focusedId,
          onSelect: () => open(w.id),
        })),
      ],
    },
    {
      id: 'help',
      label: t('menu.help'),
      items: [
        { label: t('menu.contactMe'), onSelect: () => open('mail') },
        { label: t('menu.githubProfile'), onSelect: () => openUrl(profile.links.github) },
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

function LanguageMenu() {
  const { t, language } = useT()
  const setLanguage = useSettings((s) => s.setLanguage)
  const showMenu = useContextMenu((s) => s.show)
  const current = languages.find((l) => l.value === language)

  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-label={t('menu.language', { language: current?.label ?? language })}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        showMenu(
          { clientX: box.left, clientY: box.bottom + 4 },
          t('settings.language'),
          languages.map((l) => ({
            label: l.label,
            checked: l.value === language,
            onSelect: () => setLanguage(l.value),
          })),
        )
      }}
      className="rounded-[4px] border border-current/60 px-1 text-[10px] leading-[14px] font-semibold transition-colors duration-100 hover:bg-black/10 dark:hover:bg-white/15"
    >
      {current?.short}
    </button>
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

      <div className="flex h-full items-center gap-2 px-1">
        <LanguageMenu />
        <StatusMenus />
      </div>
    </header>
  )
}
