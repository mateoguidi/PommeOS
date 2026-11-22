import type { ReactNode } from 'react'
import { useT } from '@/core/i18n'
import { FileIcon } from './FileIcon'
import type { UserItem } from './store'
import { kindLabel, type Entry } from './tree'

interface GetInfoProps {
  entry: Entry
  item?: UserItem
  where: string[]
  onClose: () => void
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-2">
      <dt className="text-right text-label-secondary">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

export function GetInfo({ entry, item, where, onClose }: GetInfoProps) {
  const { t, pick, language, locale } = useT()
  const date = (at: number) => new Date(at).toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' })

  let size: string | null = null
  if (entry.kind === 'text') {
    const bytes = new Blob([entry.content]).size
    size = bytes < 1000 ? t('info.bytes', { count: bytes }) : t('info.kb', { count: (bytes / 1000).toFixed(1) })
  } else if (entry.kind === 'folder') {
    size = entry.children.length === 1 ? t('files.item') : t('files.items', { count: entry.children.length })
  }

  return (
    <div
      className="absolute inset-0 z-20 grid place-items-center bg-black/10 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        role="dialog"
        aria-label={t('info.title', { name: entry.name })}
        className="w-80 max-w-full rounded-xl bg-surface p-4 text-[12px] text-label shadow-[0_20px_60px_rgb(0_0_0/0.3)] ring-[0.5px] ring-black/15 dark:ring-white/15"
      >
        <header className="mb-3 flex items-center gap-3 border-b border-separator pb-3">
          <FileIcon entry={entry} size={48} />
          <div className="min-w-0">
            <h2 className="truncate text-[13px] font-semibold">{entry.name}</h2>
            <p className="text-label-secondary">{kindLabel(entry, language)}</p>
          </div>
        </header>
        <dl className="space-y-1.5">
          <Row label={t('files.kind')}>{kindLabel(entry, language)}</Row>
          {size && <Row label={t('info.size')}>{size}</Row>}
          <Row label={t('info.where')}>{where.join(' › ') || '—'}</Row>
          {item && <Row label={t('info.created')}>{date(item.createdAt)}</Row>}
          {item && <Row label={t('info.modified')}>{date(item.updatedAt ?? item.createdAt)}</Row>}
          {entry.kind === 'project' && (
            <>
              <Row label={t('files.year')}>{entry.project.year}</Row>
              <Row label={t('info.about')}>{pick(entry.project.summary)}</Row>
            </>
          )}
        </dl>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-md bg-accent px-4 py-1 text-[13px] text-white transition-[filter] duration-100 hover:brightness-110 active:brightness-90"
          >
            {t('info.done')}
          </button>
        </div>
      </section>
    </div>
  )
}
