import { useEffect, useState } from 'react'
import { projects } from '@/content/projects'
import { useT } from '@/core/i18n'
import { Glyph } from '@/ui/Glyph'

interface Photo {
  src: string
  title: string
  albumId: string
}

const photos: Photo[] = projects.flatMap((p) => (p.images ?? []).map((src) => ({ src, title: p.title, albumId: p.id })))
const albums = projects.filter((p) => p.images?.length).map((p) => ({ id: p.id, title: p.title, cover: p.images![0] }))

export default function Photos() {
  const { t } = useT()
  const [albumId, setAlbumId] = useState<string | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const shown = albumId ? photos.filter((p) => p.albumId === albumId) : photos
  const current = viewing === null ? null : shown[viewing]

  const step = (delta: number) => setViewing((i) => (i === null ? i : (i + delta + shown.length) % shown.length))

  useEffect(() => {
    if (viewing === null) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Escape') setViewing(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const sidebarItem = (id: string | null, label: string, cover?: string) => (
    <li key={id ?? 'all'}>
      <button
        type="button"
        aria-current={albumId === id || undefined}
        onClick={() => {
          setAlbumId(id)
          setViewing(null)
        }}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[13px] whitespace-nowrap transition-colors duration-100 hover:bg-black/5 aria-[current=true]:bg-black/10 dark:hover:bg-white/10 dark:aria-[current=true]:bg-white/15"
      >
        {cover ? (
          <img src={cover} alt="" className="size-5 shrink-0 rounded object-cover" />
        ) : (
          <Glyph name="image" className="size-4 text-accent" />
        )}
        <span className="truncate">{label}</span>
      </button>
    </li>
  )

  return (
    <div className="@container relative h-full bg-surface text-label">
      <div className="flex h-full flex-col @xl:flex-row">
        <nav
          aria-label={t('photos.albums')}
          className="shrink-0 overflow-x-auto border-b border-separator bg-surface-secondary/70 p-2 @xl:w-48 @xl:overflow-y-auto @xl:border-r @xl:border-b-0"
        >
          <h2 className="hidden px-2 pt-1 pb-1 text-[11px] font-semibold text-label-secondary @xl:block">
            {t('photos.library')}
          </h2>
          <ul className="flex gap-1 @xl:block @xl:space-y-px">
            {sidebarItem(null, t('photos.allPhotos'))}
            <li className="hidden px-2 pt-3 pb-1 text-[11px] font-semibold text-label-secondary @xl:block">
              {t('photos.albums')}
            </li>
            {albums.map((a) => sidebarItem(a.id, a.title, a.cover))}
          </ul>
        </nav>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 items-baseline gap-2 px-4 pt-3 pb-2">
            <h2 className="text-lg font-bold">
              {albumId ? albums.find((a) => a.id === albumId)?.title : t('photos.allPhotos')}
            </h2>
            <span className="text-xs text-label-secondary">
              {shown.length === 1 ? t('photos.one') : t('photos.count', { count: shown.length })}
            </span>
          </header>
          <ul className="grid min-h-0 flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-1 overflow-y-auto px-4 pb-4">
            {shown.map((photo, i) => (
              <li key={photo.src}>
                <button
                  type="button"
                  onClick={() => setViewing(i)}
                  aria-label={photo.title}
                  className="relative block aspect-square w-full overflow-hidden rounded-md bg-surface-secondary transition-[filter] duration-100 hover:brightness-95 active:brightness-90"
                >
                  <img src={photo.src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {current && (
        <div
          role="dialog"
          aria-label={current.title}
          className="absolute inset-0 z-10 flex flex-col bg-black/95 text-white"
        >
          <div className="flex h-11 shrink-0 items-center gap-2 px-3">
            <button
              type="button"
              aria-label={t('photos.close')}
              onClick={() => setViewing(null)}
              className="grid size-7 place-items-center rounded-md hover:bg-white/15"
            >
              <Glyph name="close" className="size-4" />
            </button>
            <p className="flex-1 truncate text-center text-[13px] font-semibold">{current.title}</p>
            <span className="w-7 text-right text-xs text-white/60 tabular-nums">
              {viewing! + 1}/{shown.length}
            </span>
          </div>
          <div className="relative min-h-0 flex-1">
            <img src={current.src} alt={current.title} className="size-full object-contain select-none" />
            {shown.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={t('photos.previous')}
                  onClick={() => step(-1)}
                  className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <Glyph name="back" className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label={t('photos.next')}
                  onClick={() => step(1)}
                  className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <Glyph name="forward" className="size-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
