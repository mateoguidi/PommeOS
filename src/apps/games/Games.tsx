import { useState } from 'react'
import { projects } from '@/content/projects'
import { useT } from '@/core/i18n'
import { Glyph } from '@/ui/Glyph'

const gameIds = ['serpentini', 'sudoku']
const games = gameIds.flatMap((id) => projects.filter((p) => p.id === id && p.url))

export default function Games() {
  const { t, pick } = useT()
  const [playing, setPlaying] = useState<string | null>(null)
  const game = games.find((g) => g.id === playing)

  if (game?.url) {
    return (
      <div className="flex h-full flex-col bg-black text-white">
        <div className="flex h-10 shrink-0 items-center gap-2 bg-[#1c1c1e] px-2 text-[13px]">
          <button
            type="button"
            onClick={() => setPlaying(null)}
            className="flex items-center gap-1 rounded-md px-2 py-1 transition-colors duration-100 hover:bg-white/10 active:bg-white/15"
          >
            <Glyph name="back" className="size-4" />
            {t('games.back')}
          </button>
          <p className="flex-1 truncate text-center font-semibold">{game.title}</p>
          <button
            type="button"
            aria-label={t('games.newTab')}
            title={t('games.newTab')}
            onClick={() => window.open(game.url, '_blank', 'noopener,noreferrer')}
            className="grid size-7 place-items-center rounded-md transition-colors duration-100 hover:bg-white/10"
          >
            <Glyph name="external" className="size-4" />
          </button>
        </div>
        <iframe
          src={game.url}
          title={game.title}
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms"
          allow="fullscreen; gamepad; autoplay"
          className="min-h-0 flex-1 border-0"
        />
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-[#1c1c1e] p-6 text-white">
      <h2 className="mb-4 text-2xl font-bold">{t('games.library')}</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5">
        {games.map((g) => (
          <li key={g.id} className="overflow-hidden rounded-xl bg-white/[0.06] ring-1 ring-white/10">
            <button type="button" onClick={() => setPlaying(g.id)} className="group block w-full text-left">
              <span className="block aspect-video overflow-hidden bg-black">
                {g.images?.[0] && (
                  <img
                    src={g.images[0]}
                    alt=""
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
              </span>
              <span className="block p-3">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{g.title}</span>
                  <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold transition-[filter] group-hover:brightness-110">
                    {t('games.play')}
                  </span>
                </span>
                <span className="mt-1 block text-xs text-white/60">{pick(g.summary)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
