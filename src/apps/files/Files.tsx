import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { launchApp } from '@/core/apps/launch'
import { useDevice } from '@/core/device'
import { useT } from '@/core/i18n'
import { openInNewTab, openUrl } from '@/core/links'
import { Glyph, type GlyphName } from '@/ui/Glyph'
import { useContextMenu, type MenuEntry } from '@/ui/menu'
import { openTextFile } from '@/apps/textedit/store'
import { FileIcon } from './FileIcon'
import { GetInfo } from './GetInfo'
import { RenameField } from './RenameField'
import {
  confirmEmptyTrash,
  createUntitled,
  DRAG_TYPE,
  isTrashed,
  moveToTrash,
  pasteInto,
  renameItem,
  TRASH_ID,
  useFiles,
  useFinderNav,
} from './store'
import { kindLabel, treeFor, withUserItems, type Entry, type Folder } from './tree'

type View = 'icons' | 'list'

const LONG_PRESS_MS = 500

const isUser = (entry: Entry) => 'user' in entry && entry.user === true

const isTyping = (target: EventTarget) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

function openEntry(entry: Entry, navigate: (id: string) => void) {
  switch (entry.kind) {
    case 'folder':
      return navigate(entry.id)
    case 'text':
      return openTextFile(entry.id)
    case 'app':
    case 'document':
      return launchApp(entry.appId)
    case 'project': {
      const link = entry.project.url ?? entry.project.repo
      if (link) (new URL(link).hostname === 'github.com' ? openInNewTab : openUrl)(link)
    }
  }
}

interface ToolButtonProps {
  label: string
  glyph: GlyphName
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
}

function ToolButton({ label, glyph, onClick, disabled, pressed }: ToolButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="grid size-7 shrink-0 place-items-center rounded-md text-label-secondary transition-colors duration-100 hover:bg-black/5 active:bg-black/10 disabled:opacity-35 disabled:hover:bg-transparent aria-pressed:bg-surface aria-pressed:text-label aria-pressed:shadow-sm dark:hover:bg-white/10 dark:active:bg-white/15"
    >
      <Glyph name={glyph} className="size-4" />
    </button>
  )
}

type At = { clientX: number; clientY: number }

function useLongPress() {
  const press = useRef<{ timer: number; x: number; y: number } | null>(null)
  const fired = useRef(false)
  const cancel = () => {
    if (press.current) window.clearTimeout(press.current.timer)
    press.current = null
  }
  const handlers = (onFire: (at: At) => void) => ({
    onPointerDown: (e: PointerEvent) => {
      fired.current = false
      if (e.pointerType !== 'touch') return
      e.stopPropagation()
      cancel()
      const at = { clientX: e.clientX, clientY: e.clientY }
      press.current = {
        x: e.clientX,
        y: e.clientY,
        timer: window.setTimeout(() => {
          fired.current = true
          press.current = null
          onFire(at)
        }, LONG_PRESS_MS),
      }
    },
    onPointerMove: (e: PointerEvent) => {
      if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 8) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
  })
  return { handlers, fired }
}

export default function Files({ start }: { start?: string }) {
  const { t, pick, language } = useT()
  const os = useDevice()
  const userItems = useFiles((s) => s.items)
  const clipboard = useFiles((s) => s.clipboard)
  const { entries, homeFolderId, sidebar } = useMemo(
    () => withUserItems(treeFor(language, os), userItems),
    [language, os, userItems],
  )
  const [history, setHistory] = useState(() => ({
    stack: [start ?? useFinderNav.getState().target ?? homeFolderId],
    index: 0,
  }))
  const [selection, setSelection] = useState<string[]>([])
  const [anchorId, setAnchorId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [infoId, setInfoId] = useState<string | null>(null)
  const [dropId, setDropId] = useState<string | null>(null)
  const [view, setView] = useState<View>('icons')
  const [query, setQuery] = useState('')
  const showMenu = useContextMenu((s) => s.show)
  const lastPointer = useRef('mouse')
  const longPress = useLongPress()

  const shown = entries.get(history.stack[history.index])
  const current = shown?.kind === 'folder' ? shown : (entries.get(homeFolderId) as Folder)
  const search = query.trim().toLowerCase()
  const inTrash = current.id === TRASH_ID && !search
  const canCreate = !search && current.id !== TRASH_ID && !isTrashed(userItems, current.id)
  const items = search
    ? [...entries.values()].filter(
        (e) => e.name.toLowerCase().includes(search) && !(isUser(e) && isTrashed(userItems, e.id)),
      )
    : current.children
  const selected = selection.length === 1 ? entries.get(selection[0]) : undefined
  const info = infoId ? entries.get(infoId) : undefined

  const navigate = (id: string) => {
    setQuery('')
    setSelection([])
    if (id === current.id) return
    setHistory(({ stack, index }) => ({ stack: [...stack.slice(0, index + 1), id], index: index + 1 }))
  }
  const go = (delta: 1 | -1) => {
    setSelection([])
    setHistory((h) => ({ ...h, index: Math.min(h.stack.length - 1, Math.max(0, h.index + delta)) }))
  }
  const open = (entry: Entry) => openEntry(entry, navigate)

  useEffect(() => {
    if (start) return
    useFinderNav.setState({ target: null })
    return useFinderNav.subscribe(({ target }) => {
      if (!target) return
      useFinderNav.setState({ target: null })
      setQuery('')
      setSelection([])
      setHistory(({ stack, index }) =>
        stack[index] === target
          ? { stack, index }
          : { stack: [...stack.slice(0, index + 1), target], index: index + 1 },
      )
    })
  }, [start])

  const selectOnly = (id: string) => {
    setSelection([id])
    setAnchorId(id)
  }

  const movable = (ids: string[]) =>
    ids.filter((id) => {
      const entry = entries.get(id)
      return !!entry && isUser(entry) && !isTrashed(userItems, id)
    })

  const createItem = (kind: 'folder' | 'text') => {
    if (!canCreate) return
    const id = createUntitled(
      kind,
      current.id,
      current.children.map((e) => e.name),
    )
    selectOnly(id)
    setRenamingId(id)
  }

  const paste = () => {
    if (!canCreate) return
    const landed = pasteInto(current.id)
    if (landed.length) setSelection(landed)
  }
  const duplicate = (ids: string[]) => {
    const copies = useFiles.getState().duplicate(movable(ids), current.id)
    if (copies.length) setSelection(copies)
  }
  const trash = (ids: string[]) => {
    moveToTrash(movable(ids))
    setSelection([])
  }
  const deleteNow = (ids: string[]) => {
    const names = ids.map((id) => entries.get(id)?.name ?? '')
    const message =
      names.length === 1
        ? t('files.confirmDelete', { name: names[0] })
        : t('files.confirmDeleteItems', { count: names.length })
    if (!window.confirm(message)) return
    useFiles.getState().remove(ids)
    setSelection([])
  }
  const putBack = (ids: string[]) => useFiles.getState().putBack(ids, (id) => entries.has(id))

  const whereOf = (id: string): string[] => {
    const path: string[] = []
    const folders = [...entries.values()].filter((e): e is Folder => e.kind === 'folder')
    for (let child = id; ;) {
      const parent = folders.find((f) => f.children.some((c) => c.id === child))
      if (!parent) return path
      path.unshift(parent.name)
      child = parent.id
    }
  }

  const itemMenu = (at: At, entry: Entry) => {
    const targets = selection.includes(entry.id) ? selection : [entry.id]
    if (!selection.includes(entry.id)) selectOnly(entry.id)
    const single = targets.length === 1
    const all = targets.map((id) => entries.get(id)).filter((e): e is Entry => !!e)
    const allUser = all.every(isUser)
    const menu: MenuEntry[] = []
    if (single) menu.push({ label: t('common.open'), onSelect: () => open(entry) })
    if (allUser && all.every((e) => isTrashed(userItems, e.id))) {
      const inTrashItself = targets.filter((id) => userItems.find((i) => i.id === id)?.parentId === TRASH_ID)
      if (inTrashItself.length) menu.push({ label: t('files.putBack'), onSelect: () => putBack(inTrashItself) })
      menu.push('separator', { label: t('files.deleteNow'), onSelect: () => deleteNow(targets) })
    } else {
      if (single) menu.push({ label: t('files.getInfo'), onSelect: () => setInfoId(entry.id) })
      if (allUser) {
        const { setClipboard } = useFiles.getState()
        if (single) menu.push({ label: t('files.rename'), onSelect: () => setRenamingId(entry.id) })
        menu.push(
          { label: t('files.duplicate'), disabled: !canCreate, onSelect: () => duplicate(targets) },
          { label: t('files.copy'), onSelect: () => setClipboard({ ids: targets, cut: false }) },
          { label: t('files.cut'), onSelect: () => setClipboard({ ids: targets, cut: true }) },
          'separator',
          { label: t('files.moveToTrash'), onSelect: () => trash(targets) },
        )
      }
    }
    showMenu(at, entry.name, menu)
  }

  const backgroundMenu = (at: At) => {
    setSelection([])
    if (inTrash) {
      showMenu(at, current.name, [
        { label: t('trash.emptyAction'), disabled: items.length === 0, onSelect: confirmEmptyTrash },
      ])
    } else if (canCreate) {
      showMenu(at, current.name, [
        { label: t('files.newFolder'), onSelect: () => createItem('folder') },
        { label: t('files.newFile'), onSelect: () => createItem('text') },
        'separator',
        { label: t('files.paste'), disabled: !clipboard, onSelect: paste },
        'separator',
        { label: t('files.getInfo'), onSelect: () => setInfoId(current.id) },
      ])
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (isTyping(e.target)) return
    if (e.key === 'Escape' && infoId) {
      setInfoId(null)
      return
    }
    const mod = e.metaKey || e.ctrlKey
    const key = e.key.toLowerCase()
    const picked = movable(selection)
    const run = (action: () => void) => {
      e.preventDefault()
      action()
    }
    const { setClipboard } = useFiles.getState()
    if (mod && key === 'a') run(() => setSelection(items.map((i) => i.id)))
    else if (mod && key === 'c' && picked.length) run(() => setClipboard({ ids: picked, cut: false }))
    else if (mod && key === 'x' && picked.length) run(() => setClipboard({ ids: picked, cut: true }))
    else if (mod && key === 'v' && clipboard && canCreate) run(paste)
    else if (mod && key === 'd' && canCreate && picked.length) run(() => duplicate(selection))
    else if (mod && key === 'i' && selection.length) run(() => setInfoId(anchorId ?? selection[0]))
    else if (mod && key === 'o' && selected) run(() => open(selected))
    else if (((key === 'backspace' && mod) || key === 'delete') && picked.length) run(() => trash(selection))
  }

  const dropHandlers = (target: Entry) =>
    target.kind === 'folder'
      ? {
          'data-drop-folder': target.id,
          onDragOver: (e: DragEvent) => {
            if (!e.dataTransfer.types.includes(DRAG_TYPE)) return
            e.preventDefault()
            e.stopPropagation()
            e.dataTransfer.dropEffect = 'move'
            setDropId(target.id)
          },
          onDragLeave: () => setDropId((id) => (id === target.id ? null : id)),
          onDrop: (e: DragEvent) => {
            setDropId(null)
            const ids = e.dataTransfer.getData(DRAG_TYPE).split('\n').filter(Boolean)
            if (ids.length === 0) return
            e.preventDefault()
            e.stopPropagation()
            if (target.id === TRASH_ID) moveToTrash(ids)
            else useFiles.getState().move(ids, target.id)
          },
        }
      : {}

  const dragHandlers = (entry: Entry) =>
    isUser(entry) && entry.id !== renamingId
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            const ids = selection.includes(entry.id) ? movable(selection) : [entry.id]
            e.dataTransfer.setData(DRAG_TYPE, ids.join('\n'))
            e.dataTransfer.effectAllowed = 'move'
          },
          onDragEnd: () => setDropId(null),
        }
      : {}

  const itemHandlers = (entry: Entry) => ({
    ...longPress.handlers((at) => itemMenu(at, entry)),
    onPointerDownCapture: (e: PointerEvent) => {
      lastPointer.current = e.pointerType
    },
    onClick: (e: MouseEvent) => {
      e.stopPropagation()
      if (longPress.fired.current) return
      if (e.metaKey || e.ctrlKey) {
        setSelection((s) => (s.includes(entry.id) ? s.filter((id) => id !== entry.id) : [...s, entry.id]))
        setAnchorId(entry.id)
        return
      }
      const from = anchorId ? items.findIndex((i) => i.id === anchorId) : -1
      if (e.shiftKey && from >= 0) {
        const to = items.findIndex((i) => i.id === entry.id)
        setSelection(items.slice(Math.min(from, to), Math.max(from, to) + 1).map((i) => i.id))
        return
      }
      selectOnly(entry.id)
      if (lastPointer.current === 'touch') open(entry)
    },
    onDoubleClick: () => open(entry),
    onContextMenu: (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      itemMenu(e, entry)
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      open(entry)
    },
    ...dropHandlers(entry),
  })

  const renameField = (entry: Entry, className: string) => (
    <RenameField
      name={entry.name}
      label={t('files.rename')}
      isFile={entry.kind === 'text'}
      onDone={(value) => {
        setRenamingId(null)
        renameItem(entry.id, value)
      }}
      className={className}
    />
  )

  const isCut = (id: string) => !!clipboard?.cut && clipboard.ids.includes(id)

  return (
    <div className="@container relative flex h-full bg-surface text-label" onKeyDown={onKeyDown}>
      <nav
        aria-label={t('files.sidebar')}
        className="hidden w-44 shrink-0 overflow-y-auto border-r border-separator bg-surface-secondary/70 p-2 @lg:block"
      >
        <h2 className="px-2 pt-1 pb-1 text-[11px] font-semibold text-label-secondary">{t('files.favorites')}</h2>
        <ul className="space-y-px">
          {sidebar.map(({ folder: item, glyph }) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === current.id && !search ? 'page' : undefined}
                onClick={() => navigate(item.id)}
                {...dropHandlers(item)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[13px] transition-colors duration-100 hover:bg-black/5 active:bg-black/10 aria-[current=page]:bg-black/10 dark:hover:bg-white/10 dark:aria-[current=page]:bg-white/15 ${
                  dropId === item.id ? 'ring-2 ring-accent ring-inset' : ''
                }`}
              >
                <Glyph name={glyph} className="size-4 text-accent" />
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-11 shrink-0 items-center gap-1 border-b border-separator px-2">
          <ToolButton label={t('common.back')} glyph="back" disabled={history.index === 0} onClick={() => go(-1)} />
          <ToolButton
            label={t('common.forward')}
            glyph="forward"
            disabled={history.index === history.stack.length - 1}
            onClick={() => go(1)}
          />
          <h2 className="ml-1 min-w-0 flex-1 truncate text-[13px] font-semibold">
            {search ? t('files.searching', { query: query.trim() }) : current.name}
          </h2>
          {inTrash ? (
            <button
              type="button"
              disabled={items.length === 0}
              onClick={confirmEmptyTrash}
              className="shrink-0 rounded-md px-2 py-1 text-[13px] transition-colors duration-100 hover:bg-black/5 active:bg-black/10 disabled:opacity-35 disabled:hover:bg-transparent dark:hover:bg-white/10"
            >
              {t('trash.emptyShort')}
            </button>
          ) : (
            <>
              <ToolButton
                label={t('files.newFolder')}
                glyph="folder"
                disabled={!canCreate}
                onClick={() => createItem('folder')}
              />
              <ToolButton
                label={t('files.newFile')}
                glyph="document"
                disabled={!canCreate}
                onClick={() => createItem('text')}
              />
            </>
          )}
          <div
            role="group"
            aria-label={t('files.view')}
            className="hidden gap-0.5 rounded-lg bg-black/5 p-0.5 @md:flex dark:bg-white/10"
          >
            <ToolButton
              label={t('files.icons')}
              glyph="grid"
              pressed={view === 'icons'}
              onClick={() => setView('icons')}
            />
            <ToolButton
              label={t('files.list')}
              glyph="list"
              pressed={view === 'list'}
              onClick={() => setView('list')}
            />
          </div>
          <label className="ml-1 flex w-28 shrink-0 items-center gap-1.5 rounded-md bg-black/5 px-2 py-1 @md:w-40 dark:bg-white/10">
            <Glyph name="search" className="size-3.5 shrink-0 text-label-secondary" />
            <input
              type="search"
              aria-label={t('files.search')}
              placeholder={t('files.search')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setSelection([])
              }}
              onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-label-secondary"
            />
          </label>
        </div>

        <nav
          aria-label={t('files.sidebar')}
          className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-separator px-2 py-1.5 [scrollbar-width:none] @lg:hidden"
        >
          {sidebar.map(({ folder: item, glyph }) => (
            <button
              key={item.id}
              type="button"
              aria-current={item.id === current.id && !search ? 'page' : undefined}
              onClick={() => navigate(item.id)}
              {...dropHandlers(item)}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/5 px-3 py-1 text-[13px] aria-[current=page]:bg-accent aria-[current=page]:text-white dark:bg-white/10"
            >
              <Glyph name={glyph} className="size-3.5" />
              {item.name}
            </button>
          ))}
        </nav>

        <div
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-auto outline-none"
          onClick={() => setSelection([])}
          onContextMenu={(e) => {
            e.preventDefault()
            backgroundMenu(e)
          }}
          {...longPress.handlers(backgroundMenu)}
          {...(search ? {} : dropHandlers(current))}
        >
          {items.length === 0 ? (
            <p className="grid h-full place-items-center text-[13px] text-label-secondary">
              {search ? t('files.noResults') : inTrash ? t('trash.empty') : t('files.empty')}
            </p>
          ) : view === 'icons' ? (
            <ul className="flex flex-wrap content-start gap-2 p-3">
              {items.map((entry) => {
                const isSelected = selection.includes(entry.id)
                const renaming = entry.id === renamingId
                return (
                  <li
                    key={entry.id}
                    {...dragHandlers(entry)}
                    className={`flex w-24 flex-col items-center ${isCut(entry.id) ? 'opacity-50' : ''}`}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      {...itemHandlers(entry)}
                      className="group flex w-24 touch-manipulation flex-col items-center gap-1 rounded-md p-1 outline-none"
                    >
                      <span
                        className={`rounded-md p-1 transition-[background-color,filter] duration-100 group-focus-visible:ring-2 group-focus-visible:ring-accent group-active:brightness-90 ${
                          isSelected || dropId === entry.id ? 'bg-black/10 dark:bg-white/15' : ''
                        }`}
                      >
                        <FileIcon entry={entry} size={56} />
                      </span>
                      {!renaming && (
                        <span
                          className={`line-clamp-2 rounded px-1 text-center text-xs leading-tight break-words ${
                            isSelected ? 'bg-accent text-white' : ''
                          }`}
                        >
                          {entry.name}
                        </span>
                      )}
                    </button>
                    {renaming &&
                      renameField(
                        entry,
                        'w-full rounded border border-accent bg-surface px-1 text-center text-xs outline-none',
                      )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <table role="grid" aria-label={current.name} className="w-full text-left text-[13px]">
              <thead className="sticky top-0 bg-surface text-[11px] text-label-secondary">
                <tr className="border-b border-separator">
                  <th className="px-3 py-1.5 font-medium">{t('files.name')}</th>
                  <th className="px-3 py-1.5 font-medium">{t('files.kind')}</th>
                  <th className="px-3 py-1.5 font-medium">{t('files.year')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((entry, i) => {
                  const isSelected = selection.includes(entry.id)
                  const muted = isSelected ? '' : 'text-label-secondary'
                  return (
                    <tr
                      key={entry.id}
                      tabIndex={0}
                      aria-selected={isSelected}
                      {...itemHandlers(entry)}
                      {...dragHandlers(entry)}
                      className={`outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset ${
                        isCut(entry.id) ? 'opacity-50' : ''
                      } ${
                        dropId === entry.id
                          ? 'ring-2 ring-accent ring-inset'
                          : isSelected
                            ? 'bg-accent text-white'
                            : i % 2
                              ? 'bg-black/[0.03] dark:bg-white/[0.04]'
                              : ''
                      }`}
                    >
                      <td className="px-3 py-1">
                        <span className="flex items-center gap-2">
                          <FileIcon entry={entry} size={18} />
                          {entry.id === renamingId ? (
                            renameField(
                              entry,
                              'min-w-0 flex-1 rounded border border-accent bg-surface px-1 text-label outline-none',
                            )
                          ) : (
                            <span className="truncate">{entry.name}</span>
                          )}
                        </span>
                      </td>
                      <td className={`px-3 py-1 whitespace-nowrap ${muted}`}>{kindLabel(entry, language)}</td>
                      <td className={`px-3 py-1 ${muted}`}>{entry.kind === 'project' ? entry.project.year : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        <footer className="shrink-0 border-t border-separator px-3 py-1 text-[11px] text-label-secondary">
          {selection.length > 1
            ? t('files.selected', { count: selection.length, total: items.length })
            : items.length === 1
              ? t('files.item')
              : t('files.items', { count: items.length })}
        </footer>
      </section>

      {selected && (
        <aside
          aria-label={t('files.preview')}
          className="hidden w-60 shrink-0 flex-col items-center gap-3 overflow-y-auto border-l border-separator p-4 text-center @3xl:flex"
        >
          <FileIcon entry={selected} size={96} />
          <div>
            <h2 className="text-sm font-semibold break-words">{selected.name}</h2>
            <p className="text-xs text-label-secondary">
              {kindLabel(selected, language)}
              {selected.kind === 'project' && ` · ${selected.project.year}`}
            </p>
          </div>
          {selected.kind === 'project' && (
            <>
              <p className="text-left text-xs leading-relaxed">{pick(selected.project.summary)}</p>
              <ul className="flex flex-wrap justify-center gap-1">
                {selected.project.tags.map(pick).map((tag) => (
                  <li key={tag} className="rounded-full bg-surface-secondary px-2 py-0.5 text-[11px]">
                    {tag}
                  </li>
                ))}
              </ul>
            </>
          )}
          {selected.kind === 'text' && selected.content && (
            <p className="line-clamp-6 w-full text-left text-xs whitespace-pre-wrap text-label-secondary">
              {selected.content}
            </p>
          )}
          <button
            type="button"
            onClick={() => open(selected)}
            className="rounded-md bg-accent px-4 py-1 text-[13px] text-white transition-[filter] duration-100 hover:brightness-110 active:brightness-90"
          >
            {t('common.open')}
          </button>
        </aside>
      )}

      {info && (
        <GetInfo
          entry={info}
          item={userItems.find((i) => i.id === info.id)}
          where={whereOf(info.id)}
          onClose={() => setInfoId(null)}
        />
      )}
    </div>
  )
}
