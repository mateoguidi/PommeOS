import { useMemo, useState } from 'react'
import { useT } from '@/core/i18n'
import { Glyph } from '@/ui/Glyph'
import { createUntitled, isTrashed, revealInFinder, useFiles, type UserItem } from '@/apps/files/store'
import { useTextEdit } from './store'

type Font = 'sans' | 'serif' | 'mono'

const fonts: Record<Font, string> = {
  sans: 'font-sans',
  serif: 'font-serif',
  mono: 'font-mono',
}

function useDocuments(): UserItem[] {
  const items = useFiles((s) => s.items)
  return useMemo(
    () =>
      items
        .filter((i) => i.kind === 'text' && !isTrashed(items, i.id))
        .sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt)),
    [items],
  )
}

function Picker() {
  const { t, locale } = useT()
  const documents = useDocuments()
  const newDocument = () => useTextEdit.setState({ fileId: createUntitled('text', 'documents') })

  return (
    <div className="flex h-full flex-col bg-surface text-label">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-separator px-4">
        <h2 className="flex-1 text-[13px] font-semibold">{t('textedit.recent')}</h2>
        <button
          type="button"
          onClick={newDocument}
          className="rounded-md bg-accent px-3 py-1 text-[13px] text-white transition-[filter] duration-100 hover:brightness-110 active:brightness-90"
        >
          {t('textedit.new')}
        </button>
      </div>
      {documents.length === 0 ? (
        <p className="grid flex-1 place-items-center p-6 text-center text-[13px] text-label-secondary">
          {t('textedit.none')}
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto p-2">
          {documents.map((doc) => (
            <li key={doc.id}>
              <button
                type="button"
                onClick={() => useTextEdit.setState({ fileId: doc.id })}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10"
              >
                <Glyph name="document" className="size-5 shrink-0 text-label-secondary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{doc.name}</span>
                  <span className="block truncate text-[11px] text-label-secondary">
                    {(doc.content ?? '').split('\n')[0] || t('textedit.empty')}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-label-secondary">
                  {new Date(doc.updatedAt ?? doc.createdAt).toLocaleDateString(locale, { dateStyle: 'medium' })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function TextEdit() {
  const fileId = useTextEdit((s) => s.fileId)
  const file = useFiles((s) => s.items.find((i) => i.id === fileId && i.kind === 'text'))
  const write = useFiles((s) => s.write)
  const { t } = useT()
  const [font, setFont] = useState<Font>('sans')
  const [size, setSize] = useState(15)

  if (!file) return <Picker />
  const text = file.content ?? ''
  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  const toolButton =
    'grid size-7 shrink-0 place-items-center rounded-md text-label-secondary hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10'

  return (
    <div className="flex h-full flex-col bg-surface text-label">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-separator px-2">
        <button
          type="button"
          aria-label={t('textedit.recent')}
          title={t('textedit.recent')}
          onClick={() => useTextEdit.setState({ fileId: null })}
          className={toolButton}
        >
          <Glyph name="back" className="size-4" />
        </button>
        <h2 className="ml-1 min-w-0 flex-1 truncate text-[13px] font-semibold">{file.name}</h2>
        <select
          aria-label={t('textedit.font')}
          value={font}
          onChange={(e) => setFont(e.target.value as Font)}
          className="rounded-md bg-black/5 px-1.5 py-1 text-[12px] outline-none dark:bg-white/10"
        >
          <option value="sans">Sans</option>
          <option value="serif">Serif</option>
          <option value="mono">Mono</option>
        </select>
        <button
          type="button"
          aria-label={t('textedit.smaller')}
          title={t('textedit.smaller')}
          onClick={() => setSize((s) => Math.max(11, s - 2))}
          className={`${toolButton} text-[11px] font-semibold`}
        >
          A
        </button>
        <button
          type="button"
          aria-label={t('textedit.bigger')}
          title={t('textedit.bigger')}
          onClick={() => setSize((s) => Math.min(32, s + 2))}
          className={`${toolButton} text-[15px] font-semibold`}
        >
          A
        </button>
        <button
          type="button"
          aria-label={t('desktop.showInFiles')}
          title={t('desktop.showInFiles')}
          onClick={() => revealInFinder(file.parentId)}
          className={toolButton}
        >
          <Glyph name="folder" className="size-4" />
        </button>
      </div>
      <textarea
        aria-label={file.name}
        value={text}
        onChange={(e) => write(file.id, e.target.value)}
        placeholder={t('textedit.placeholder')}
        className={`min-h-0 flex-1 resize-none bg-surface px-6 py-5 leading-relaxed outline-none placeholder:text-label-secondary/70 ${fonts[font]}`}
        style={{ fontSize: size }}
      />
      <footer className="shrink-0 border-t border-separator px-3 py-1 text-[11px] text-label-secondary">
        {t('textedit.count', { words, characters: text.length })}
      </footer>
    </div>
  )
}
