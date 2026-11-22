import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { launchApp } from '@/core/apps/launch'
import { t } from '@/core/i18n'
import { notify } from '@/core/notifications'
import { playSound } from '@/core/sounds'
import { openTextFile } from '@/apps/textedit/store'

export interface UserItem {
  id: string
  kind: 'folder' | 'text'
  name: string
  parentId: string
  trashedFrom?: string
  content?: string
  createdAt: number
  updatedAt?: number
}

export const TRASH_ID = 'trash'

export const DRAG_TYPE = 'application/x-pommeos-entry'

interface FilesState {
  items: UserItem[]
  create: (kind: UserItem['kind'], parentId: string, name: string) => string
  rename: (id: string, name: string) => void
  write: (id: string, content: string) => void
  move: (ids: string[], parentId: string) => void
  putBack: (ids: string[], exists: (folderId: string) => boolean) => void
  remove: (ids: string[]) => void
  emptyTrash: () => void
  duplicate: (ids: string[], parentId: string) => string[]
  clipboard: { ids: string[]; cut: boolean } | null
  setClipboard: (clipboard: FilesState['clipboard']) => void
}

const newId = () =>
  `user:${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`

function withDescendants(items: UserItem[], ids: string[]): Set<string> {
  const found = new Set(ids)
  let grew = true
  while (grew) {
    grew = false
    for (const item of items) {
      if (!found.has(item.id) && found.has(item.parentId)) {
        found.add(item.id)
        grew = true
      }
    }
  }
  return found
}

export function isInside(items: UserItem[], folderId: string, id: string): boolean {
  return withDescendants(items, [id]).has(folderId)
}

export function isTrashed(items: UserItem[], id: string): boolean {
  const byId = new Map(items.map((item) => [item.id, item]))
  for (let item = byId.get(id); item; item = byId.get(item.parentId)) {
    if (item.parentId === TRASH_ID) return true
  }
  return false
}

export const useFiles = create<FilesState>()(
  persist(
    (set, get) => ({
      items: [],
      create: (kind, parentId, name) => {
        const item: UserItem = { id: newId(), kind, name, parentId, createdAt: Date.now() }
        if (kind === 'text') item.content = ''
        set(({ items }) => ({ items: [...items, item] }))
        return item.id
      },
      rename: (id, name) =>
        set(({ items }) => ({ items: items.map((i) => (i.id === id ? { ...i, name, updatedAt: Date.now() } : i)) })),
      write: (id, content) =>
        set(({ items }) => ({
          items: items.map((i) => (i.id === id ? { ...i, content, updatedAt: Date.now() } : i)),
        })),
      move: (ids, parentId) =>
        set(({ items }) => ({
          items: items.map((i) => {
            if (!ids.includes(i.id) || i.parentId === parentId || isInside(items, parentId, i.id)) return i
            if (parentId === TRASH_ID) return { ...i, parentId, trashedFrom: i.parentId }
            const { trashedFrom: _, ...rest } = i
            return { ...rest, parentId }
          }),
        })),
      putBack: (ids, exists) =>
        set(({ items }) => ({
          items: items.map((i) => {
            if (!ids.includes(i.id) || i.parentId !== TRASH_ID) return i
            const { trashedFrom, ...rest } = i
            const home = trashedFrom && exists(trashedFrom) && !isTrashed(items, trashedFrom) ? trashedFrom : 'desktop'
            return { ...rest, parentId: home }
          }),
        })),
      remove: (ids) =>
        set(({ items }) => {
          const gone = withDescendants(items, ids)
          return { items: items.filter((i) => !gone.has(i.id)) }
        }),
      emptyTrash: () =>
        set(({ items }) => {
          const gone = withDescendants(
            items,
            items.filter((i) => i.parentId === TRASH_ID).map((i) => i.id),
          )
          return { items: items.filter((i) => !gone.has(i.id)) }
        }),
      duplicate: (ids, parentId) => {
        const { items } = get()
        const copies: UserItem[] = []
        const now = Date.now()
        const copy = (item: UserItem, into: string, name: string) => {
          const id = newId()
          const { trashedFrom: _, ...rest } = item
          copies.push({ ...rest, id, parentId: into, name, createdAt: now, updatedAt: now })
          items.filter((i) => i.parentId === item.id).forEach((child) => copy(child, id, child.name))
          return id
        }
        const taken = items.filter((i) => i.parentId === parentId).map((i) => i.name)
        const top = ids.flatMap((id) => {
          const item = items.find((i) => i.id === id)
          if (!item || isInside(items, parentId, id)) return []
          const [base, extension] = splitExtension(item.name, item.kind === 'text')
          const name = taken.includes(item.name)
            ? uniqueName(`${base} ${t('files.copySuffix')}`, taken, extension)
            : item.name
          taken.push(name)
          return [copy(item, parentId, name)]
        })
        set({ items: [...items, ...copies] })
        return top
      },
      clipboard: null,
      setClipboard: (clipboard) => set({ clipboard }),
    }),
    {
      name: 'pommeos:files',
      version: 1,
      partialize: ({ items }) => ({ items }),
    },
  ),
)

export function uniqueName(base: string, taken: string[], extension = ''): string {
  const names = new Set(taken.map((n) => n.toLowerCase()))
  let name = `${base}${extension}`
  for (let n = 2; names.has(name.toLowerCase()); n++) name = `${base} ${n}${extension}`
  return name
}

export function splitExtension(name: string, isFile: boolean): [base: string, extension: string] {
  const dot = name.lastIndexOf('.')
  return isFile && dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, '']
}

export function moveToTrash(ids: string[]) {
  if (ids.length === 0) return
  useFiles.getState().move(ids, TRASH_ID)
  playSound('trash')
}

export function confirmEmptyTrash() {
  const count = useFiles.getState().items.filter((i) => i.parentId === TRASH_ID).length
  if (count === 0 || !window.confirm(t('trash.confirmEmpty'))) return
  useFiles.getState().emptyTrash()
  playSound('trash')
  notify({
    appId: 'files',
    title: t('trash.emptied'),
    body: count === 1 ? t('files.item') : t('files.items', { count }),
  })
}

export const useFinderNav = create<{ target: string | null }>()(() => ({ target: null }))

export function revealInFinder(folderId: string) {
  useFinderNav.setState({ target: folderId })
  launchApp('files')
}

export function createUntitled(kind: UserItem['kind'], parentId: string, alsoTaken: string[] = []) {
  const { items, create } = useFiles.getState()
  const taken = [...alsoTaken, ...items.filter((i) => i.parentId === parentId).map((i) => i.name)]
  const name =
    kind === 'folder'
      ? uniqueName(t('files.untitledFolder'), taken)
      : uniqueName(t('files.untitledFile'), taken, '.txt')
  return create(kind, parentId, name)
}

export function renameItem(id: string, value: string | null) {
  const { items, rename } = useFiles.getState()
  const item = items.find((i) => i.id === id)
  const name = value?.trim().replace(/\//g, ':')
  if (!item || !name || name === item.name) return
  const taken = items.filter((i) => i.parentId === item.parentId && i.id !== id).map((i) => i.name)
  const [base, extension] = splitExtension(name, item.kind === 'text')
  rename(id, uniqueName(base, taken, extension))
}

export function pasteInto(parentId: string): string[] {
  const { clipboard, move, duplicate, setClipboard } = useFiles.getState()
  if (!clipboard) return []
  if (!clipboard.cut) return duplicate(clipboard.ids, parentId)
  move(clipboard.ids, parentId)
  setClipboard(null)
  return clipboard.ids
}

export function openItem(item: Pick<UserItem, 'id' | 'kind'>) {
  if (item.kind === 'folder') revealInFinder(item.id)
  else openTextFile(item.id)
}
