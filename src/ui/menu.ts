import { create } from 'zustand'

export type MenuEntry =
  | {
      label: string
      onSelect?: () => void
      disabled?: boolean
      checked?: boolean
      shortcut?: string
    }
  | 'separator'

export function focusItem(menu: HTMLElement | null, direction: 1 | -1) {
  const items = [...(menu?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])') ?? [])]
  if (items.length === 0) return
  const index = items.indexOf(document.activeElement as HTMLElement)
  items[(index + direction + items.length) % items.length].focus()
}

interface ContextMenuState {
  menu: { x: number; y: number; label: string; items: MenuEntry[] } | null
  show: (at: { clientX: number; clientY: number }, label: string, items: MenuEntry[]) => void
  close: () => void
}

export const useContextMenu = create<ContextMenuState>()((set) => ({
  menu: null,
  show: (at, label, items) => set({ menu: { x: at.clientX, y: at.clientY, label, items } }),
  close: () => set({ menu: null }),
}))
