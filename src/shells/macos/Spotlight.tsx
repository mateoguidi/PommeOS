import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { isTrashed, openItem, useFiles } from '@/apps/files/store'
import { noteLines, useNotes } from '@/apps/notes/store'
import { linkSections } from '@/content/links'
import { projects } from '@/content/projects'
import { appsFor, type AppId } from '@/core/apps/registry'
import type { AppDefinition } from '@/core/apps/types'
import { useT } from '@/core/i18n'
import type { MessageKey } from '@/core/messages'
import { openUrl } from '@/core/links'
import { AppIcon } from '@/ui/AppIcon'
import { Glyph, type GlyphName } from '@/ui/Glyph'
import { useSpotlight } from './spotlight'
import { useDesktop } from './store'

type Group = 'apps' | 'files' | 'projects' | 'links' | 'notes' | 'web'

interface Result {
  id: string
  group: Group
  title: string
  subtitle?: string
  app?: AppDefinition
  glyph?: GlyphName
  run: () => void
}

const groupTitles: Record<Group, MessageKey> = {
  web: 'spotlight.web',
  apps: 'spotlight.apps',
  files: 'spotlight.files',
  projects: 'spotlight.projects',
  links: 'spotlight.links',
  notes: 'spotlight.notes',
}
const groupOrder: Group[] = ['web', 'apps', 'files', 'projects', 'links', 'notes']
const PER_GROUP = 5

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

function score(text: string | undefined, query: string) {
  if (!text) return 0
  const folded = fold(text)
  if (folded.startsWith(query)) return 3
  if (folded.split(/[\s\-_./]+/).some((word) => word.startsWith(query))) return 2
  return folded.includes(query) ? 1 : 0
}

const looksLikeUrl = (text: string) => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(text)

export function Spotlight() {
  const setOpen = useSpotlight((s) => s.setOpen)
  const notes = useNotes((s) => s.notes)
  const items = useFiles((s) => s.items)
  const { t, pick } = useT()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const close = () => setOpen(false)

  const index = useMemo<Result[]>(() => {
    const open = (id: AppId) => useDesktop.getState().open(id)
    return [
      ...appsFor('macos').map((app) => ({
        id: `app:${app.id}`,
        group: 'apps' as const,
        title: pick(app.name),
        app,
        run: () => open(app.id as AppId),
      })),
      ...items
        .filter((item) => !isTrashed(items, item.id))
        .map((item) => ({
          id: `file:${item.id}`,
          group: 'files' as const,
          title: item.name,
          subtitle: item.kind === 'text' ? item.content?.split('\n').find(Boolean) : undefined,
          glyph: item.kind === 'folder' ? ('folder' as const) : ('document' as const),
          run: () => openItem(item),
        })),
      ...projects.map((p) => ({
        id: `project:${p.id}`,
        group: 'projects' as const,
        title: p.title,
        subtitle: pick(p.summary),
        glyph: 'folder' as const,
        run: () => {
          const link = p.url ?? p.repo
          if (link) openUrl(link)
          else open('files')
        },
      })),
      ...(linkSections[0]?.items ?? []).map((item) => ({
        id: `link:${item.url}`,
        group: 'links' as const,
        title: pick(item.title),
        subtitle: item.url.replace(/^mailto:/, ''),
        glyph: item.glyph ?? ('compass' as const),
        run: () => (item.url.startsWith('mailto:') ? open('mail') : openUrl(item.url)),
      })),
      ...notes.map((note) => {
        const [title, preview] = noteLines(note)
        return {
          id: `note:${note.id}`,
          group: 'notes' as const,
          title: title || t('notes.untitled'),
          subtitle: preview,
          glyph: 'note' as const,
          run: () => {
            useNotes.getState().select(note.id)
            open('notes')
          },
        }
      }),
    ]
  }, [notes, items, pick, t])

  const results = useMemo(() => {
    const q = fold(query.trim())
    if (!q) return []
    const scored = index
      .map((r) => ({ r, s: Math.max(score(r.title, q) * 2, score(r.subtitle, q)) }))
      .filter(({ s }) => s > 0)
      .sort((a, b) => b.s - a.s)
    const grouped = groupOrder.flatMap((g) =>
      scored
        .filter(({ r }) => r.group === g)
        .slice(0, PER_GROUP)
        .map(({ r }) => r),
    )
    if (looksLikeUrl(query.trim())) {
      const url = /^https?:\/\//i.test(query.trim()) ? query.trim() : `https://${query.trim()}`
      grouped.unshift({
        id: 'web',
        group: 'web',
        title: t('spotlight.openUrl', { url }),
        glyph: 'compass',
        run: () => openUrl(url),
      })
    }
    return grouped
  }, [index, query, t])

  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (result: Result | undefined) => {
    if (!result) return
    close()
    result.run()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      transition={{ duration: 0.12 }}
      className="absolute inset-0 z-50"
      onPointerDown={(e) => e.target === e.currentTarget && close()}
    >
      <motion.div
        role="dialog"
        aria-label={t('spotlight.label')}
        initial={{ scale: 0.97, y: -6 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 36 }}
        className="glass absolute top-[18%] left-1/2 w-[min(640px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-2xl text-label shadow-[0_24px_70px_rgb(0_0_0/0.35)] [--glass-bg:var(--menu-bg)]"
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <Glyph name="search" className="size-5 shrink-0 text-label-secondary" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                if (results.length)
                  setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
              } else if (e.key === 'Enter') {
                e.preventDefault()
                choose(results[active])
              } else if (e.key === 'Escape') {
                e.preventDefault()
                close()
              }
            }}
            placeholder={t('spotlight.placeholder')}
            aria-label={t('spotlight.placeholder')}
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="spotlight-results"
            aria-activedescendant={results[active] ? `spotlight-${results[active].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-xl outline-none placeholder:text-label-secondary"
          />
        </div>

        {query.trim() && (
          <ul
            ref={list}
            id="spotlight-results"
            role="listbox"
            className="max-h-[min(60vh,440px)] overflow-y-auto border-t border-separator p-1.5"
          >
            {results.length === 0 && (
              <li className="px-3 py-6 text-center text-[13px] text-label-secondary">{t('spotlight.none')}</li>
            )}
            {results.map((result, i) => (
              <li key={result.id} role="presentation">
                {(i === 0 || results[i - 1].group !== result.group) && (
                  <p className="px-3 pt-2 pb-1 text-[11px] font-semibold text-label-secondary">
                    {t(groupTitles[result.group])}
                  </p>
                )}
                <div
                  id={`spotlight-${result.id}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onClick={() => choose(result)}
                  className="flex items-center gap-3 rounded-lg px-3 py-1.5 aria-selected:bg-accent aria-selected:text-white"
                >
                  {result.app ? (
                    <AppIcon app={result.app} size={24} />
                  ) : (
                    <span className="grid size-6 shrink-0 place-items-center">
                      <Glyph name={result.glyph ?? 'document'} className="size-4.5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px]">{result.title}</span>
                  </span>
                  {result.subtitle && (
                    <span className="max-w-[45%] truncate text-[11px] opacity-60">{result.subtitle}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </motion.div>
  )
}
