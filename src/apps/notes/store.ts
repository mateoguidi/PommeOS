import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { t } from '@/core/i18n'

export interface Note {
  id: string
  body: string
  updatedAt: number
}

interface NotesState {
  notes: Note[]
  selectedId: string | null
  create: () => void
  update: (id: string, body: string) => void
  remove: (id: string) => void
  select: (id: string) => void
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

const welcome: Note = { id: newId(), body: t('notes.welcome'), updatedAt: Date.now() }

export const useNotes = create<NotesState>()(
  persist(
    (set) => ({
      notes: [welcome],
      selectedId: welcome.id,
      create: () => {
        const note: Note = { id: newId(), body: '', updatedAt: Date.now() }
        set(({ notes }) => ({ notes: [note, ...notes], selectedId: note.id }))
      },
      update: (id, body) =>
        set(({ notes }) => ({ notes: notes.map((n) => (n.id === id ? { ...n, body, updatedAt: Date.now() } : n)) })),
      remove: (id) =>
        set(({ notes, selectedId }) => {
          const rest = notes.filter((n) => n.id !== id)
          return { notes: rest, selectedId: selectedId === id ? (rest[0]?.id ?? null) : selectedId }
        }),
      select: (selectedId) => set({ selectedId }),
    }),
    { name: 'pommeos:notes', version: 1 },
  ),
)

export function noteLines(note: Note): [title: string, preview: string] {
  const lines = note.body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return [lines[0] ?? '', lines[1] ?? '']
}
