import { useState } from 'react'
import { useT } from '@/core/i18n'
import { Glyph, type GlyphName } from '@/ui/Glyph'
import { noteLines, useNotes, type Note } from './store'

function ToolButton({
  label,
  glyph,
  onClick,
  disabled,
}: {
  label: string
  glyph: GlyphName
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-7 place-items-center rounded-md text-label-secondary transition-colors duration-100 hover:bg-black/5 active:bg-black/10 disabled:opacity-35 disabled:hover:bg-transparent dark:hover:bg-white/10 dark:active:bg-white/15"
    >
      <Glyph name={glyph} className="size-4" />
    </button>
  )
}

function stamp(note: Note, locale: string) {
  const date = new Date(note.updatedAt)
  const today = new Date().toDateString() === date.toDateString()
  return today
    ? date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Notes() {
  const { t, locale } = useT()
  const { notes, selectedId, create, update, remove, select } = useNotes()
  const [pane, setPane] = useState<'list' | 'editor'>('list')
  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt)
  const selected = notes.find((n) => n.id === selectedId)

  return (
    <div className="@container flex h-full bg-surface text-label">
      <aside
        aria-label={t('notes.list')}
        className={`w-full shrink-0 flex-col border-r border-separator bg-surface-secondary/60 @2xl:flex @2xl:w-64 ${
          pane === 'editor' ? 'hidden' : 'flex'
        }`}
      >
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-separator px-3">
          <h2 className="text-[13px] font-semibold">{t('notes.list')}</h2>
          <ToolButton
            label={t('notes.new')}
            glyph="plus"
            onClick={() => {
              create()
              setPane('editor')
            }}
          />
        </div>
        {sorted.length === 0 ? (
          <p className="grid flex-1 place-items-center text-[13px] text-label-secondary">{t('notes.empty')}</p>
        ) : (
          <ul className="flex-1 space-y-px overflow-y-auto p-2">
            {sorted.map((note) => {
              const [title, preview] = noteLines(note)
              const active = note.id === selectedId
              return (
                <li key={note.id}>
                  <button
                    type="button"
                    aria-current={active || undefined}
                    onClick={() => {
                      select(note.id)
                      setPane('editor')
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left transition-colors duration-100 ${
                      active ? 'bg-[#ffd23f]/60 dark:bg-[#ffd23f]/30' : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="block truncate text-[13px] font-semibold">{title || t('notes.untitled')}</span>
                    <span className="block truncate text-xs text-label-secondary">
                      <span className="text-label">{stamp(note, locale)}</span> {preview || t('notes.noText')}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </aside>

      <section
        aria-label={t('notes.editor')}
        className={`min-w-0 flex-1 flex-col @2xl:flex ${pane === 'list' ? 'hidden' : 'flex'}`}
      >
        <div className="flex h-11 shrink-0 items-center gap-1 border-b border-separator px-2">
          <span className="@2xl:hidden">
            <ToolButton label={t('notes.list')} glyph="back" onClick={() => setPane('list')} />
          </span>
          <span className="flex-1 text-center text-xs text-label-secondary">{selected && stamp(selected, locale)}</span>
          <ToolButton
            label={t('notes.delete')}
            glyph="trash"
            disabled={!selected}
            onClick={() => {
              if (!selected) return
              remove(selected.id)
              setPane('list')
            }}
          />
        </div>
        {selected ? (
          <textarea
            key={selected.id}
            aria-label={t('notes.editor')}
            value={selected.body}
            onChange={(e) => update(selected.id, e.target.value)}
            autoFocus={!selected.body}
            spellCheck
            className="min-h-0 flex-1 resize-none bg-surface p-5 text-[14px] leading-relaxed outline-none select-text first-line:text-xl first-line:font-bold"
          />
        ) : (
          <p className="grid flex-1 place-items-center text-[13px] text-label-secondary">{t('notes.empty')}</p>
        )}
      </section>
    </div>
  )
}
