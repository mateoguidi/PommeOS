import { Glyph } from '@/ui/Glyph'
import type { MenuEntry } from '@/ui/menu'

export function MenuItems({ items, onClose }: { items: MenuEntry[]; onClose: () => void }) {
  const hasChecks = items.some((item) => item !== 'separator' && item.checked !== undefined)
  return items.map((item, i) =>
    item === 'separator' ? (
      <li key={i} role="separator" className="mx-2.5 my-1 h-px bg-separator" />
    ) : (
      <li key={i} role="none">
        <button
          type="button"
          role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
          aria-checked={item.checked}
          disabled={item.disabled}
          onClick={() => {
            onClose()
            item.onSelect?.()
          }}
          className={`flex w-full items-center gap-1 rounded-[5px] py-[3px] pr-4 text-left ${hasChecks ? 'pl-1' : 'pl-2.5'}  text-[13px] outline-none hover:bg-accent hover:text-white focus-visible:bg-accent focus-visible:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-current`}
        >
          {hasChecks && (
            <span className="w-2.5 shrink-0">
              {item.checked && <Glyph name="check" strokeWidth={2.8} className="size-2.5" />}
            </span>
          )}
          {item.label}
          {item.shortcut && <span className="ml-auto pl-6 opacity-60">{item.shortcut}</span>}
        </button>
      </li>
    ),
  )
}
