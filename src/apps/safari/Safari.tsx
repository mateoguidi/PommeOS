import { useState, type FormEvent } from 'react'
import { linkSections, type LinkItem } from '@/content/links'
import { pick, useT } from '@/core/i18n'
import type { Language } from '@/core/types'
import { openUrl, selectUrl, useBrowser } from '@/core/links'
import { Glyph, type GlyphName } from '@/ui/Glyph'

const blockedHosts = [
  'github.com',
  'linkedin.com',
  'google.com',
  'youtube.com',
  'x.com',
  'twitter.com',
  'facebook.com',
  'instagram.com',
]

const isBlocked = (url: URL) => blockedHosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))

const tileColors = ['#ff6b4a', '#2f7bff', '#22b04b', '#a259ff', '#ff9f0a', '#0fb5ae', '#ff375f']

function toUrl(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  try {
    return new URL(/^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).href
  } catch {
    return null
  }
}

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
      disabled={disabled}
      onClick={onClick}
      className="grid size-7 shrink-0 place-items-center rounded-md text-label-secondary transition-colors duration-100 hover:bg-black/5 active:bg-black/10 disabled:opacity-35 disabled:hover:bg-transparent dark:hover:bg-white/10 dark:active:bg-white/15"
    >
      <Glyph name={glyph} className="size-4" />
    </button>
  )
}

function shortAddress(url: string) {
  const parsed = new URL(url)
  if (parsed.protocol === 'mailto:') return parsed.pathname
  return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname.replace(/\/$/, '')}`
}

function Tile({ item, color, language }: { item: LinkItem; color: string; language: Language }) {
  const title = pick(item.title, language)
  return (
    <a href={item.url} className="group flex flex-col items-center gap-1.5 text-center">
      <span
        className="grid size-16 place-items-center rounded-2xl text-2xl font-semibold text-white shadow-sm transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
        style={{ background: color }}
      >
        {item.glyph ? <Glyph name={item.glyph} className="size-7" /> : title[0]}
      </span>
      <span className="w-full truncate text-xs">{title}</span>
    </a>
  )
}

function Row({ item, color, language }: { item: LinkItem; color: string; language: Language }) {
  const title = pick(item.title, language)
  return (
    <a
      href={item.url}
      className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-100 hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:active:bg-white/15"
    >
      <span
        className="grid size-8 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white"
        style={{ background: color }}
      >
        {title[0]}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">{title}</span>
        <span className="block truncate text-[11px] text-label-secondary">{item.detail ?? shortAddress(item.url)}</span>
      </span>
    </a>
  )
}

function StartPage() {
  const { pick, language } = useT()
  return (
    <div className="h-full space-y-8 overflow-y-auto bg-surface-secondary p-8">
      {linkSections
        .filter((section) => section.items.length > 0)
        .map((section) => (
          <section key={pick(section.title)}>
            <h2 className="mb-3 text-lg font-bold">{pick(section.title)}</h2>
            {section.tiles ? (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-5">
                {section.items.map((item, i) => (
                  <li key={item.url}>
                    <Tile item={item} color={tileColors[i % tileColors.length]} language={language} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-1">
                {section.items.map((item, i) => (
                  <li key={item.url}>
                    <Row item={item} color={tileColors[i % tileColors.length]} language={language} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
    </div>
  )
}

function Blocked({ url }: { url: URL }) {
  const { t } = useT()
  return (
    <div className="grid h-full place-items-center bg-surface-secondary p-6 text-center">
      <div className="max-w-sm space-y-3">
        <Glyph name="compass" className="mx-auto size-12 text-label-secondary" />
        <h2 className="text-lg font-semibold">{t('safari.blockedTitle', { host: url.hostname })}</h2>
        <p className="text-[13px] text-label-secondary">{t('safari.blockedBody')}</p>
        <button
          type="button"
          onClick={() => window.open(url.href, '_blank', 'noopener,noreferrer')}
          className="rounded-md bg-accent px-4 py-1 text-[13px] text-white transition-[filter] duration-100 hover:brightness-110 active:brightness-90"
        >
          {t('safari.newTab')}
        </button>
      </div>
    </div>
  )
}

export default function Safari() {
  const { t } = useT()
  const current = useBrowser(selectUrl)
  const canBack = useBrowser((s) => s.index > 0)
  const canForward = useBrowser((s) => s.index < s.history.length - 1)
  const go = useBrowser((s) => s.go)
  const navigate = useBrowser((s) => s.navigate)
  const [reloads, setReloads] = useState(0)
  const url = current ? new URL(current) : null
  const trusted = url?.origin === window.location.origin || url?.pathname.toLowerCase().endsWith('.pdf')

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next = toUrl(String(new FormData(e.currentTarget).get('address') ?? ''))
    if (next) openUrl(next)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  return (
    <div className="flex h-full flex-col bg-surface text-label">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-separator bg-titlebar px-2">
        <ToolButton label={t('common.back')} glyph="back" disabled={!canBack} onClick={() => go(-1)} />
        <ToolButton label={t('common.forward')} glyph="forward" disabled={!canForward} onClick={() => go(1)} />
        <ToolButton
          label={t('safari.reload')}
          glyph="reload"
          disabled={!url}
          onClick={() => setReloads((n) => n + 1)}
        />
        <ToolButton label={t('safari.home')} glyph="home" disabled={!url} onClick={() => navigate(null)} />
        <form onSubmit={submit} className="mx-1 min-w-0 flex-1">
          <input
            key={current ?? 'start'}
            name="address"
            aria-label={t('safari.address')}
            defaultValue={current ?? ''}
            placeholder={t('safari.placeholder')}
            onFocus={(e) => e.currentTarget.select()}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full rounded-md bg-black/5 px-3 py-1 text-center text-[13px] outline-none placeholder:text-label-secondary focus:text-left focus:ring-2 focus:ring-accent/50 dark:bg-white/10"
          />
        </form>
        <ToolButton
          label={t('safari.newTab')}
          glyph="external"
          disabled={!url}
          onClick={() => url && window.open(url.href, '_blank', 'noopener,noreferrer')}
        />
      </div>

      <div className="relative min-h-0 flex-1">
        {!url ? (
          <StartPage />
        ) : isBlocked(url) ? (
          <Blocked url={url} />
        ) : (
          <iframe
            key={`${url.href}#${reloads}`}
            src={url.href}
            title={url.hostname}
            sandbox={
              trusted
                ? undefined
                : 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads'
            }
            className="size-full border-0 bg-white"
          />
        )}
      </div>
    </div>
  )
}
