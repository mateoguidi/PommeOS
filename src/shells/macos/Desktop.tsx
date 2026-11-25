import {
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type Ref,
} from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { desktopAppIds, getApp, type AppId } from '@/core/apps/registry'
import type { AppDefinition } from '@/core/apps/types'
import { useSettings } from '@/core/store/settings'
import { useT } from '@/core/i18n'
import { useResolvedTheme } from '@/core/theme'
import { useViewport } from '@/core/useViewport'
import { AppIcon } from '@/ui/AppIcon'
import { useContextMenu, type MenuEntry } from '@/ui/menu'
import { FileIcon } from '@/apps/files/FileIcon'
import { RenameField } from '@/apps/files/RenameField'
import {
  createUntitled,
  DRAG_TYPE,
  moveToTrash,
  openItem,
  pasteInto,
  renameItem,
  revealInFinder,
  TRASH_ID,
  useFiles,
  type UserItem,
} from '@/apps/files/store'
import type { Entry } from '@/apps/files/tree'
import {
  CELL_HEIGHT,
  CELL_WIDTH,
  cellKey,
  cellToPoint,
  gridSize,
  ICON_WIDTH,
  layout,
  nearestFree,
  pointToCell,
  useDesktopIcons,
  type Cell,
} from './desktopIcons'
import { DOCK_RESERVE, MENU_BAR_HEIGHT, useDesktop } from './store'
import { Window } from './Window'

const DESKTOP_ID = 'desktop'

type Icon = { id: string; kind: 'app'; app: AppDefinition } | { id: string; kind: 'item'; item: UserItem }

const asEntry = (item: UserItem): Entry =>
  item.kind === 'folder'
    ? { kind: 'folder', id: item.id, name: item.name, children: [], user: true }
    : { kind: 'text', id: item.id, name: item.name, content: item.content ?? '', user: true }

interface DesktopIconProps {
  icon: Icon
  selected: boolean
  renaming: boolean
  onSelect: (additive: boolean) => void
  onOpen: () => void
  onRenamed: (name: string | null) => void
  onContextMenu: (e: MouseEvent) => void
  onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void
  ref?: Ref<HTMLButtonElement>
}

function DesktopIcon({
  icon,
  selected,
  renaming,
  onSelect,
  onOpen,
  onRenamed,
  onContextMenu,
  onPointerDown,
  ref,
}: DesktopIconProps) {
  const { t, pick } = useT()
  const name = icon.kind === 'app' ? pick(icon.app.name) : icon.item.name

  return (
    <div className="flex w-[88px] flex-col items-center gap-1">
      <button
        ref={ref}
        type="button"
        aria-pressed={selected}
        aria-label={renaming ? name : undefined}
        onClick={(e) => onSelect(e.metaKey || e.shiftKey)}
        onContextMenu={onContextMenu}
        onPointerDown={onPointerDown}
        onDoubleClick={onOpen}
        onKeyDown={(e) => e.key === 'Enter' && onOpen()}
        className="flex w-[88px] flex-col items-center gap-1 rounded-md outline-none"
      >
        <span
          className={`grid size-16 place-items-center rounded-lg p-1 transition-[background-color,filter] duration-100 active:brightness-75 ${selected ? 'bg-black/25 ring-1 ring-white/30' : ''}`}
        >
          {icon.kind === 'app' ? (
            <AppIcon app={icon.app} size={56} />
          ) : (
            <FileIcon entry={asEntry(icon.item)} size={56} />
          )}
        </span>
        {!renaming && (
          <span
            className={`line-clamp-2 rounded px-1 text-center text-xs leading-tight font-medium break-words text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] ${
              selected ? 'bg-accent [text-shadow:none]' : ''
            }`}
          >
            {name}
          </span>
        )}
      </button>
      {renaming && (
        <RenameField
          name={name}
          label={t('files.rename')}
          isFile={icon.kind === 'item' && icon.item.kind === 'text'}
          onDone={onRenamed}
          className="w-full rounded border border-accent bg-surface px-1 text-center text-xs text-label outline-none"
        />
      )}
    </div>
  )
}

interface Marquee {
  x0: number
  y0: number
  x1: number
  y1: number
}

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

const DRAG_THRESHOLD = 4

interface IconDrag {
  ids: string[]
  dx: number
  dy: number
}

const isTyping = (target: EventTarget) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

function folderAt(x: number, y: number): string | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const id = (el as HTMLElement).closest<HTMLElement>('[data-drop-folder]')?.dataset.dropFolder
    if (id) return id
  }
  return null
}

export function Desktop() {
  const windows = useDesktop((s) => s.windows)
  const overview = useDesktop((s) => s.overview)
  const focus = useDesktop((s) => s.focus)
  const open = useDesktop((s) => s.open)
  const showMenu = useContextMenu((s) => s.show)
  const setTheme = useSettings((s) => s.setTheme)
  const items = useFiles((s) => s.items)
  const clipboard = useFiles((s) => s.clipboard)
  const theme = useResolvedTheme()
  const { t } = useT()
  const [selected, setSelected] = useState<string[]>([])
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [marquee, setMarquee] = useState<Marquee | null>(null)
  const icons = useRef(new Map<string, HTMLElement>())
  const savedCells = useDesktopIcons((s) => s.cells)
  const place = useDesktopIcons((s) => s.place)
  const viewport = useViewport()
  const [drag, setDrag] = useState<IconDrag | null>(null)
  const press = useRef<{ id: string; x: number; y: number; moving: boolean } | null>(null)
  const justDragged = useRef(false)

  const desktopIcons = useMemo<Icon[]>(
    () => [
      ...desktopAppIds.flatMap((id) => {
        const app = getApp(id)
        return app ? [{ id, kind: 'app' as const, app }] : []
      }),
      ...items.filter((i) => i.parentId === DESKTOP_ID).map((item) => ({ id: item.id, kind: 'item' as const, item })),
    ],
    [items],
  )
  const ids = desktopIcons.map((i) => i.id)
  const isItem = (id: string) => id.startsWith('user:')

  const width = viewport.width
  const { cols, rows } = gridSize(width, viewport.height - MENU_BAR_HEIGHT - DOCK_RESERVE)
  const { result: cells } = layout(ids, savedCells, cols, rows)
  const pointOf = (id: string) => cellToPoint(cells.get(id) as Cell, width)

  const openIcon = (icon: Icon) => (icon.kind === 'app' ? open(icon.app.id as AppId) : openItem(icon.item))

  const placeAt = (moved: string[], x: number, y: number) => {
    const taken = new Set(ids.filter((id) => !moved.includes(id)).map((id) => cellKey(cells.get(id) as Cell)))
    const placed: Record<string, Cell> = {}
    for (const id of moved) {
      const cell = nearestFree(pointToCell(x, y, width, cols, rows), taken, cols, rows)
      taken.add(cellKey(cell))
      placed[id] = cell
    }
    place(placed)
  }

  const onIconPointerDown = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    press.current = { id, x: e.clientX, y: e.clientY, moving: false }
  }

  const onIconPointerMove = (e: PointerEvent<Element>) => {
    const p = press.current
    if (!p) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    if (!p.moving) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      p.moving = true
      const moving = selected.includes(p.id) ? selected : [p.id]
      if (!selected.includes(p.id)) setSelected([p.id])
      setDrag({ ids: moving, dx, dy })
      return
    }
    setDrag((d) => d && { ...d, dx, dy })
  }

  const onIconPointerUp = (e: PointerEvent<Element>) => {
    const p = press.current
    press.current = null
    if (!p?.moving || !drag) return
    justDragged.current = true
    setDrag(null)
    const folder = folderAt(e.clientX, e.clientY)
    const movable = drag.ids.filter(isItem)
    if (folder && folder !== DESKTOP_ID && movable.length) {
      if (folder === TRASH_ID) moveToTrash(movable)
      else useFiles.getState().move(movable, folder)
      return
    }
    const taken = new Set(ids.filter((id) => !drag.ids.includes(id)).map((id) => cellKey(cells.get(id) as Cell)))
    const placed: Record<string, Cell> = {}
    for (const id of drag.ids) {
      const from = pointOf(id)
      const cell = nearestFree(pointToCell(from.x + drag.dx, from.y + drag.dy, width, cols, rows), taken, cols, rows)
      taken.add(cellKey(cell))
      placed[id] = cell
    }
    place(placed)
  }

  const select = (id: string, additive: boolean) =>
    setSelected((current) =>
      !additive ? [id] : current.includes(id) ? current.filter((s) => s !== id) : [...current, id],
    )

  const newItem = (kind: 'folder' | 'text') => {
    const id = createUntitled(kind, DESKTOP_ID)
    setSelected([id])
    setRenamingId(id)
  }
  const paste = () => {
    const landed = pasteInto(DESKTOP_ID)
    if (landed.length) setSelected(landed)
  }

  const desktopMenu = (e: MouseEvent) => {
    if (e.target !== e.currentTarget) return
    e.preventDefault()
    setSelected([])
    showMenu(e, t('desktop.label'), [
      { label: t('files.newFolder'), onSelect: () => newItem('folder') },
      { label: t('files.newFile'), onSelect: () => newItem('text') },
      { label: t('files.paste'), disabled: !clipboard, onSelect: paste },
      'separator',
      { label: t('menu.aboutSite'), onSelect: () => open('about') },
      { label: t('desktop.openFiles'), onSelect: () => open('files') },
      { label: t('desktop.openTerminal'), onSelect: () => open('terminal') },
      'separator',
      { label: t('desktop.changeWallpaper'), onSelect: () => open('settings') },
      {
        label: theme === 'dark' ? t('desktop.lightAppearance') : t('desktop.darkAppearance'),
        onSelect: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      },
      'separator',
      { label: t('desktop.selectAll'), onSelect: () => setSelected(ids) },
    ])
  }

  const iconMenu = (e: MouseEvent, icon: Icon) => {
    e.preventDefault()
    const targets = selected.includes(icon.id) ? selected : [icon.id]
    setSelected(targets)
    const targetIcons = desktopIcons.filter((i) => targets.includes(i.id))
    const menu: MenuEntry[] = [
      {
        label: targets.length > 1 ? t('desktop.openItems', { count: targets.length }) : t('common.open'),
        onSelect: () => targetIcons.forEach(openIcon),
      },
    ]
    if (targets.every(isItem)) {
      const { duplicate, setClipboard } = useFiles.getState()
      if (targets.length === 1) menu.push({ label: t('files.rename'), onSelect: () => setRenamingId(icon.id) })
      menu.push(
        { label: t('files.duplicate'), onSelect: () => setSelected(duplicate(targets, DESKTOP_ID)) },
        { label: t('files.copy'), onSelect: () => setClipboard({ ids: targets, cut: false }) },
        'separator',
        { label: t('files.moveToTrash'), onSelect: () => moveToTrash(targets) },
      )
    }
    menu.push('separator', {
      label: t('desktop.showInFiles'),
      onSelect: () => (icon.kind === 'app' ? open('files') : revealInFinder(DESKTOP_ID)),
    })
    showMenu(e, t('desktop.icon'), menu)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (isTyping(e.target) || (e.target as Element).closest?.('[data-window-id]')) return
    const mod = e.metaKey || e.ctrlKey
    const key = e.key.toLowerCase()
    const picked = selected.filter(isItem)
    const { setClipboard, duplicate } = useFiles.getState()
    const run = (action: () => void) => {
      e.preventDefault()
      action()
    }
    if (mod && key === 'a') run(() => setSelected(ids))
    else if (mod && key === 'c' && picked.length) run(() => setClipboard({ ids: picked, cut: false }))
    else if (mod && key === 'x' && picked.length) run(() => setClipboard({ ids: picked, cut: true }))
    else if (mod && key === 'v' && clipboard) run(paste)
    else if (mod && key === 'd' && picked.length) run(() => setSelected(duplicate(picked, DESKTOP_ID)))
    else if (((key === 'backspace' && mod) || key === 'delete') && picked.length) run(() => moveToTrash(picked))
  }

  const acceptsDrop = (e: DragEvent) =>
    e.dataTransfer.types.includes(DRAG_TYPE) && !(e.target as Element).closest('[data-window-id]')

  return (
    <main
      className={`absolute inset-x-0 top-7 bottom-0 isolate z-0 ${
        marquee ? 'cursor-(--cursor-crosshair) [&_*]:cursor-(--cursor-crosshair)' : ''
      }`}
      onKeyDown={onKeyDown}
      onDragOver={(e) => {
        if (!acceptsDrop(e)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
      }}
      onDrop={(e) => {
        if (!acceptsDrop(e)) return
        e.preventDefault()
        const dropped = e.dataTransfer.getData(DRAG_TYPE).split('\n').filter(Boolean)
        useFiles.getState().move(dropped, DESKTOP_ID)
        const box = e.currentTarget.getBoundingClientRect()
        placeAt(dropped, e.clientX - box.left - ICON_WIDTH / 2, e.clientY - box.top - 30)
      }}
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget || e.button !== 0) return
        setSelected([])
        focus(null)
        e.currentTarget.setPointerCapture(e.pointerId)
        const box = e.currentTarget.getBoundingClientRect()
        const x = e.clientX - box.left
        const y = e.clientY - box.top
        setMarquee({ x0: x, y0: y, x1: x, y1: y })
      }}
      onPointerMove={(e) => {
        if (!marquee) return
        const box = e.currentTarget.getBoundingClientRect()
        const next = {
          ...marquee,
          x1: clamp(e.clientX - box.left, box.width),
          y1: clamp(e.clientY - box.top, box.height),
        }
        setMarquee(next)
        const left = box.left + Math.min(next.x0, next.x1)
        const right = box.left + Math.max(next.x0, next.x1)
        const top = box.top + Math.min(next.y0, next.y1)
        const bottom = box.top + Math.max(next.y0, next.y1)
        setSelected(
          ids.filter((id) => {
            const r = icons.current.get(id)?.getBoundingClientRect()
            return !!r && r.left < right && r.right > left && r.top < bottom && r.bottom > top
          }),
        )
      }}
      onContextMenu={desktopMenu}
      onPointerUp={() => setMarquee(null)}
      onPointerCancel={() => setMarquee(null)}
    >
      <ul aria-label={t('desktop.label')}>
        {desktopIcons.map((icon) => {
          const { id } = icon
          const point = pointOf(id)
          const offset = drag?.ids.includes(id) ? drag : null
          const cut = !!clipboard?.cut && clipboard.ids.includes(id)
          return (
            <li
              key={id}
              onPointerMove={onIconPointerMove}
              onPointerUp={onIconPointerUp}
              onPointerCancel={() => {
                press.current = null
                setDrag(null)
              }}
              className={`absolute ${offset ? 'z-10 opacity-80' : 'transition-[left,top] duration-200 ease-out'} ${cut ? 'opacity-50' : ''}`}
              style={{
                left: point.x + (offset?.dx ?? 0),
                top: point.y + (offset?.dy ?? 0),
                width: CELL_WIDTH - 8,
                minHeight: CELL_HEIGHT - 12,
              }}
            >
              <DesktopIcon
                ref={(el) => {
                  if (el) icons.current.set(id, el)
                  else icons.current.delete(id)
                }}
                icon={icon}
                selected={selected.includes(id)}
                renaming={renamingId === id}
                onOpen={() => openIcon(icon)}
                onRenamed={(name) => {
                  setRenamingId(null)
                  renameItem(id, name)
                }}
                onSelect={(additive) => {
                  if (justDragged.current) {
                    justDragged.current = false
                    return
                  }
                  select(id, additive)
                }}
                onContextMenu={(e) => iconMenu(e, icon)}
                onPointerDown={(e) => onIconPointerDown(e, id)}
              />
            </li>
          )
        })}
      </ul>

      {marquee && (
        <div
          aria-hidden
          className="pointer-events-none absolute border border-[rgb(230_230_230/0.85)] bg-[rgb(150_150_150/0.28)]"
          style={{
            left: Math.min(marquee.x0, marquee.x1),
            top: Math.min(marquee.y0, marquee.y1),
            width: Math.abs(marquee.x1 - marquee.x0),
            height: Math.abs(marquee.y1 - marquee.y0),
          }}
        />
      )}

      <AnimatePresence>
        {overview && (
          <motion.div
            key="overview"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => useDesktop.getState().setOverview(false)}
            className="absolute inset-0 bg-black/35"
            style={{ zIndex: 0 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {windows.map((win) => (
          <Window key={win.id} win={win} />
        ))}
      </AnimatePresence>
    </main>
  )
}
