import { useState } from 'react'
import { motion } from 'motion/react'

interface PowerButtonProps {
  label: string
  onPowered: () => void
  autoFocus?: boolean
  className?: string
}

export function PowerButton({ label, onPowered, autoFocus, className = '' }: PowerButtonProps) {
  const [powering, setPowering] = useState(false)

  return (
    <div className={`relative grid size-11 place-items-center ${className}`}>
      {!powering &&
        [0, 1.2].map((delay) => (
          <motion.span
            key={delay}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full border border-white/50 will-change-[transform,opacity]"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.7], opacity: [0.6, 0] }}
            transition={{ duration: 2.4, delay, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}
      {powering && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full bg-white/60 will-change-[transform,opacity]"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          onAnimationComplete={onPowered}
        />
      )}
      <motion.button
        autoFocus={autoFocus}
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setPowering(true)}
        whileHover={powering ? undefined : { scale: 1.06 }}
        whileTap={powering ? undefined : { scale: 0.9 }}
        animate={powering ? { scale: [0.88, 1.08, 1] } : undefined}
        transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
        className={`relative grid size-11 place-items-center rounded-full border-[0.5px] border-white/30 bg-white/18 transition-[background-color] duration-150 will-change-transform hover:bg-white/30 ${powering ? 'text-[#1d1d1f]' : 'text-white'} focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none`}
      >
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-white/95 will-change-[opacity]"
          initial={false}
          animate={{ opacity: powering ? 1 : 0 }}
          transition={{ duration: 0.25 }}
        />
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          aria-hidden
          className="relative size-5"
        >
          {['M6.3 6.8a8 8 0 1 0 11.4 0', 'M12 3v8'].map((d, i) => (
            <motion.path
              key={d}
              d={d}
              initial={false}
              animate={{ pathLength: powering ? [0, 1] : 1 }}
              transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeInOut' }}
            />
          ))}
        </svg>
      </motion.button>
    </div>
  )
}
