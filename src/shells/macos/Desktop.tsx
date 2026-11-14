import { AnimatePresence, motion } from 'motion/react'
import { useDesktop } from './store'
import { Window } from './Window'

export function Desktop() {
  const windows = useDesktop((s) => s.windows)
  const overview = useDesktop((s) => s.overview)
  const focus = useDesktop((s) => s.focus)

  return (
    <main
      className="absolute inset-x-0 top-7 bottom-0 isolate z-0"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) focus(null)
      }}
    >
      <AnimatePresence>
        {overview && (
          <motion.div
            key="overview"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => useDesktop.getState().setOverview(false)}
            className="absolute inset-0 bg-black/35"
            style={{ zIndex: 0 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {windows.map((win) => (
          <Window key={win.id} win={win} />
        ))}
      </AnimatePresence>
    </main>
  )
}
