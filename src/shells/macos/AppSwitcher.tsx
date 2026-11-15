import { motion } from 'motion/react'
import { getApp } from '@/core/apps/registry'
import { useT } from '@/core/i18n'
import { AppIcon } from '@/ui/AppIcon'
import { useSwitcher } from './switcher'

export function AppSwitcher() {
  const ids = useSwitcher((s) => s.ids)
  const index = useSwitcher((s) => s.index)
  const { select, commit } = useSwitcher.getState()
  const { t, pick } = useT()
  if (!ids) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-50 grid place-items-center">
      <motion.div
        role="listbox"
        aria-label={t('switcher.label')}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.12 }}
        className="glass pointer-events-auto flex max-w-[90vw] gap-1 overflow-x-auto rounded-3xl p-3 shadow-[0_20px_60px_rgb(0_0_0/0.3)]"
      >
        {ids.map((id, i) => {
          const app = getApp(id)
          if (!app) return null
          const selected = i === index
          return (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={selected}
              onPointerEnter={() => select(i)}
              onClick={() => {
                select(i)
                commit()
              }}
              className={`flex w-24 shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 ${
                selected ? 'bg-black/15 dark:bg-white/20' : ''
              }`}
            >
              <AppIcon app={app} size={72} />
              <span className={`w-full truncate text-center text-xs text-label ${selected ? '' : 'invisible'}`}>
                {pick(app.name)}
              </span>
            </button>
          )
        })}
      </motion.div>
    </div>
  )
}
