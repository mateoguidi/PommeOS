import { useEffect, useLayoutEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { focusItem, useContextMenu } from '@/ui/menu'
import { MenuItems } from '@/ui/MenuItems'

const MARGIN = 4

export function ContextMenu() {
  const menu = useContextMenu((s) => s.menu)
  const close = useContextMenu((s) => s.close)
  const ref = useRef<HTMLUListElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!menu || !el) return
    const { width, height } = el.getBoundingClientRect()
    const left = Math.max(MARGIN, Math.min(menu.x, window.innerWidth - width - MARGIN))
    const top = menu.y + height > window.innerHeight - MARGIN ? Math.max(MARGIN, menu.y - height) : menu.y
    el.style.left = `${left}px`
    el.style.top = `${top}px`
    el.focus({ preventScroll: true })
  }, [menu])

  useEffect(() => {
    if (!menu) return
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close()
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('blur', close)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('blur', close)
      window.removeEventListener('resize', close)
    }
  }, [menu, close])

  if (!menu) return null

  return (
    <motion.ul
      key={`${menu.x},${menu.y}`}
      ref={ref}
      role="menu"
      aria-label={menu.label}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.1 }}
      onKeyDown={(e) => {
        const keys: Record<string, () => void> = {
          Escape: close,
          ArrowDown: () => focusItem(ref.current, 1),
          ArrowUp: () => focusItem(ref.current, -1),
        }
        const handler = keys[e.key]
        if (handler) {
          e.preventDefault()
          handler()
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="glass fixed z-50 min-w-52 rounded-lg p-1 text-label shadow-[0_10px_30px_rgb(0_0_0/0.25)] outline-none"
      style={{ left: menu.x, top: menu.y }}
    >
      <MenuItems items={menu.items} onClose={close} />
    </motion.ul>
  )
}
