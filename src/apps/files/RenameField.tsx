import { useRef } from 'react'
import { splitExtension } from './store'

interface RenameFieldProps {
  name: string
  label: string
  isFile: boolean
  onDone: (name: string | null) => void
  className: string
}

export function RenameField({ name, label, isFile, onDone, className }: RenameFieldProps) {
  const done = useRef(false)
  const finish = (value: string | null) => {
    if (done.current) return
    done.current = true
    onDone(value)
  }
  return (
    <input
      autoFocus
      aria-label={label}
      defaultValue={name}
      spellCheck={false}
      onFocus={(e) => {
        e.currentTarget.setSelectionRange(0, splitExtension(name, isFile)[0].length)
      }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') finish(e.currentTarget.value)
        if (e.key === 'Escape') finish(null)
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
      className={className}
    />
  )
}
