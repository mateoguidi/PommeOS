import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { appName, appsFor, dockAppsFor, type AppId } from '@/core/apps/registry'
import type { AppDefinition } from '@/core/apps/types'
import { useT } from '@/core/i18n'
import { AppIcon } from '@/ui/AppIcon'
import { usePhone } from './store'

const PAGE_SIZE = 24

function HomeIcon({ app, showName }: { app: AppDefinition; showName: boolean }) {
  const launch = usePhone((s) => s.launch)
  const icon = useRef<HTMLSpanElement>(null)
  const { pick } = useT()

  return (
    <button
      type="button"
      onClick={() => {
        const rect = icon.current?.getBoundingClientRect()
        launch(app.id as AppId, rect && { x: rect.x, y: rect.y, width: rect.width, height: rect.height })
      }}
      className="group flex flex-col items-center gap-1.5 rounded-2xl outline-offset-4"
    >
      <AppIcon ref={icon} app={app} size={60} fill={1} className="transition-[filter] group-active:brightness-75" />
      {showName ? (
        <span className="max-w-[4.5rem] truncate text-[11px] text-white drop-shadow">{pick(appName(app, 'ios'))}</span>
      ) : (
        <span className="sr-only">{pick(appName(app, 'ios'))}</span>
      )}
    </button>
  )
}

export function HomeScreen({ appOpen }: { appOpen: boolean }) {
  const dockApps = dockAppsFor('ios')
  const homeApps = appsFor('ios').filter((app) => !dockApps.includes(app))
  const pages: AppDefinition[][] = []
  for (let i = 0; i < homeApps.length; i += PAGE_SIZE) pages.push(homeApps.slice(i, i + PAGE_SIZE))
  if (pages.length === 0) pages.push([])

  const scroller = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(0)
  const { t } = useT()

  return (
    <motion.div
      inert={appOpen}
      animate={appOpen ? { scale: 0.92, opacity: 0.5 } : { scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      className="flex h-full flex-col"
    >
      <div
        ref={scroller}
        onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pages.map((apps, i) => (
          <ul
            key={i}
            aria-label={pages.length > 1 ? t('ios.page', { page: i + 1, total: pages.length }) : t('ios.homeScreen')}
            className="grid w-full shrink-0 snap-start auto-rows-min grid-cols-4 gap-x-4 gap-y-6 px-6 pt-[calc(var(--status-bar-height)+1.25rem)]"
          >
            {apps.map((app) => (
              <li key={app.id} className="flex justify-center">
                <HomeIcon app={app} showName />
              </li>
            ))}
          </ul>
        ))}
      </div>

      {pages.length > 1 && (
        <div className="flex justify-center gap-2 py-3">
          {pages.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={t('ios.goToPage', { page: i + 1 })}
              aria-current={i === page || undefined}
              onClick={() => scroller.current?.scrollTo({ left: i * scroller.current.clientWidth, behavior: 'smooth' })}
              className={`size-[7px] rounded-full transition-colors ${i === page ? 'bg-white' : 'bg-white/40'}`}
            />
          ))}
        </div>
      )}

      <nav
        aria-label={t('dock.label')}
        className="glass mx-3 mb-[max(env(safe-area-inset-bottom),0.75rem)] grid grid-cols-4 justify-items-center rounded-[2rem] p-3"
      >
        {dockApps.map((app) => (
          <HomeIcon key={app.id} app={app} showName={false} />
        ))}
      </nav>
    </motion.div>
  )
}
