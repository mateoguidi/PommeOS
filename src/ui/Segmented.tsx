import { motion } from 'motion/react'
import { useId } from 'react'

interface SegmentedProps<T extends string> {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
}

export function Segmented<T extends string>({ value, options, onChange, label }: SegmentedProps<T>) {
  const highlight = useId()

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="isolate inline-flex rounded-lg bg-black/5 p-0.5 dark:bg-white/10"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className="relative rounded-md px-3 py-1 text-[13px] text-label transition-opacity active:opacity-60"
        >
          {option.value === value && (
            <motion.span
              layoutId={highlight}
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              className="absolute inset-0 rounded-md bg-surface shadow-sm"
            />
          )}
          <span className="relative z-10">{option.label}</span>
        </button>
      ))}
    </div>
  )
}
