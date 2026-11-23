import { useRef, type DragEvent } from 'react'
import {
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { useShallow } from 'zustand/react/shallow'
import { confirmEmptyTrash, DRAG_TYPE, moveToTrash, TRASH_ID, useFiles } from '@/apps/files/store'
import { dockAppsFor, type AppId } from '@/core/apps/registry'
import type { AppDefinition } from '@/core/apps/types'
import { useT } from '@/core/i18n'
import { AppIcon } from '@/ui/AppIcon'
import { useContextMenu } from '@/ui/menu'
import { useDesktop } from './store'

const BASE_SIZE = 48
const MAX_SIZE = 76
const REACH = 150

interface DockItemProps {
  app: AppDefinition
  pointerX: MotionValue<number>
  running: boolean
  magnify: boolean
}

function DockItem({ app, pointerX, running, magnify }: DockItemProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const open = useDesktop((s) => s.open)
  const [icon, animate] = useAnimate<HTMLSpanElement>()
  const showMenu = useContextMenu((s) => s.show)
  const { t, pick } = useT()
  const name = pick(app.name)
  const trashDrop =
    app.id === 'trash'
      ? {
          'data-drop-folder': TRASH_ID,
          onDragOver: (e: DragEvent) => {
            if (!e.dataTransfer.types.includes(DRAG_TYPE)) return
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
          },
          onDrop: (e: DragEvent) => {
            e.preventDefault()
            moveToTrash(e.dataTransfer.getData(DRAG_TYPE).split('\n').filter(Boolean))
          },
        }
      : {}

  const distance = useTransform(pointerX, (x) => {
    const bounds = ref.current?.getBoundingClientRect()
    return bounds ? x - bounds.left - bounds.width / 2 : Infinity
  })
  const target = useTransform(distance, [-REACH, 0, REACH], [BASE_SIZE, MAX_SIZE, BASE_SIZE])
  const size = useSpring(target, { mass: 0.1, stiffness: 180, damping: 13 })

  return (
    <li className="relative flex flex-col items-center">
      <motion.button
        ref={ref}
        type="button"
        aria-label={running ? t('dock.running', { app: name }) : name}
        onClick={() => {
          if (!running && app.component && magnify) {
            animate(icon.current, { y: [0, -22, 0, -10, 0] }, { duration: 0.75, ease: 'easeOut' })
          }
          open(app.id as AppId)
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          const id = app.id as AppId
          const { minimize, close } = useDesktop.getState()
          showMenu(
            e,
            name,
            id === 'trash'
              ? [
                  { label: t('common.open'), onSelect: () => open(id) },
                  'separator',
                  {
                    label: t('trash.emptyAction'),
                    disabled: !useFiles.getState().items.some((i) => i.parentId === TRASH_ID),
                    onSelect: confirmEmptyTrash,
                  },
                ]
              : running
                ? [
                    { label: t('dock.show'), onSelect: () => open(id) },
                    { label: t('dock.hide'), onSelect: () => minimize(id) },
                    'separator',
                    { label: t('dock.quit'), onSelect: () => close(id) },
                  ]
                : [{ label: t('common.open'), onSelect: () => open(id) }],
          )
        }}
        {...trashDrop}
        style={magnify ? { width: size, height: size } : { width: BASE_SIZE, height: BASE_SIZE }}
        className="group relative rounded-[22.5%] outline-offset-4"
      >
        <motion.span ref={icon} className="block size-full">
          <AppIcon app={app} className="size-full transition-[filter] duration-100 group-active:brightness-75" />
        </motion.span>
        <span className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-md bg-surface/90 px-2.5 py-1 text-[13px] whitespace-nowrap text-label opacity-0 shadow-md ring-[0.5px] ring-black/10 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          {name}
        </span>
      </motion.button>
      <span
        aria-hidden
        className={`absolute -bottom-[5px] size-1 rounded-full bg-black/70 dark:bg-white/80 ${running ? '' : 'invisible'}`}
      />
    </li>
  )
}

export function Dock() {
  const { t } = useT()
  const apps = dockAppsFor('macos').filter((app) => app.id !== 'trash')
  const trash = dockAppsFor('macos').find((app) => app.id === 'trash')
  const runningIds = useDesktop(useShallow((s) => s.windows.map((w) => w.id)))
  const trashFull = useFiles((s) => s.items.some((i) => i.parentId === TRASH_ID))
  const pointerX = useMotionValue(Infinity)
  const magnify = !useReducedMotion()

  return (
    <footer className="pointer-events-none absolute inset-x-0 bottom-1.5 z-20 flex justify-center">
      <nav
        aria-label={t('dock.label')}
        onMouseMove={(e) => pointerX.set(e.clientX)}
        onMouseLeave={() => pointerX.set(Infinity)}
        className="glass pointer-events-auto rounded-2xl px-1.5 pt-1.5 pb-2"
      >
        <ul className="flex h-12 items-end gap-1.5">
          {apps.map((app) => (
            <DockItem
              key={app.id}
              app={app}
              pointerX={pointerX}
              running={runningIds.includes(app.id as AppId)}
              magnify={magnify}
            />
          ))}
          {trash && (
            <>
              <li aria-hidden className="mx-0.5 h-10 w-px self-center bg-black/15 dark:bg-white/20" />
              <DockItem
                app={trashFull ? { ...trash, icon: { ...trash.icon, glyph: 'trashFull' } } : trash}
                pointerX={pointerX}
                running={runningIds.includes('trash')}
                magnify={magnify}
              />
            </>
          )}
        </ul>
      </nav>
    </footer>
  )
}
