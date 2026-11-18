import { useState } from 'react'
import { profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { Glyph, type GlyphName } from '@/ui/Glyph'
import { addMonths, isBirthday, startOfMonth } from './dates'
import { MonthGrid } from './MonthGrid'

function NavButton({ label, glyph, onClick }: { label: string; glyph: GlyphName; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-7 place-items-center rounded-md text-label-secondary transition-colors duration-100 hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:active:bg-white/15"
    >
      <Glyph name={glyph} className="size-4" />
    </button>
  )
}

export default function Calendar() {
  const { t, locale } = useT()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(() => new Date())
  const firstName = profile.name.split(/\s+/)[0]

  const goToday = () => {
    const now = new Date()
    setMonth(startOfMonth(now))
    setSelected(now)
  }

  return (
    <div className="@container flex h-full flex-col bg-surface text-label">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-separator px-4">
        <h2 className="flex-1 truncate text-lg">
          <span className="font-bold capitalize">{month.toLocaleDateString(locale, { month: 'long' })}</span>{' '}
          <span className="text-label-secondary">{month.getFullYear()}</span>
        </h2>
        <NavButton label={t('calendar.previous')} glyph="back" onClick={() => setMonth((m) => addMonths(m, -1))} />
        <button
          type="button"
          onClick={goToday}
          className="rounded-md px-2.5 py-1 text-[13px] transition-colors duration-100 hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:active:bg-white/15"
        >
          {t('calendar.today')}
        </button>
        <NavButton label={t('calendar.next')} glyph="forward" onClick={() => setMonth((m) => addMonths(m, 1))} />
      </header>

      <div className="flex min-h-0 flex-1 flex-col @2xl:flex-row">
        <div className="min-h-0 flex-1">
          <MonthGrid
            month={month}
            selected={selected}
            onSelect={(day) => {
              setSelected(day)
              if (day.getMonth() !== month.getMonth()) setMonth(startOfMonth(day))
            }}
          />
        </div>
        <aside className="shrink-0 border-t border-separator p-4 @2xl:w-56 @2xl:border-t-0 @2xl:border-l">
          <h3 className="text-[13px] font-semibold capitalize">
            {selected.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </h3>
          {isBirthday(selected) ? (
            <p className="mt-3 rounded-md border-l-[3px] border-accent bg-accent/10 px-2.5 py-1.5 text-[13px]">
              {t('calendar.birthday', { name: firstName })}
            </p>
          ) : (
            <p className="mt-3 text-[13px] text-label-secondary">{t('calendar.noEvents')}</p>
          )}
        </aside>
      </div>
    </div>
  )
}
