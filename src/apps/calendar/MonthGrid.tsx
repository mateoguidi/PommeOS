import { profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { useClock } from '@/core/useClock'
import { isBirthday, monthGrid, sameDay, weekStart, weekdayNames } from './dates'

const firstName = profile.name.split(/\s+/)[0]

interface MonthGridProps {
  month: Date
  selected?: Date | null
  onSelect?: (day: Date) => void
  compact?: boolean
}

export function MonthGrid({ month, selected, onSelect, compact = false }: MonthGridProps) {
  const { t, locale, language } = useT()
  const today = useClock(60_000)
  const first = weekStart(language)
  const days = monthGrid(month, first)

  return (
    <div className={compact ? 'text-[11px]' : 'flex h-full flex-col'}>
      <div
        className={`grid grid-cols-7 text-center text-label-secondary ${compact ? 'mb-1' : 'border-b border-separator py-1.5 text-xs'}`}
      >
        {weekdayNames(locale, first, compact ? 'narrow' : 'short').map((name, i) => (
          <span key={i} className="capitalize">
            {name}
          </span>
        ))}
      </div>
      <div className={`grid grid-cols-7 ${compact ? 'gap-0.5' : 'flex-1 grid-rows-6'}`}>
        {days.map((day) => {
          const inMonth = day.getMonth() === month.getMonth()
          const isToday = sameDay(day, today)
          const isSelected = !!selected && sameDay(day, selected)
          const birthday = isBirthday(day)
          const number = (
            <span
              className={`grid place-items-center rounded-full tabular-nums ${compact ? 'size-6' : 'size-7 text-[13px]'} ${
                isToday
                  ? 'bg-[#ff3b30] font-semibold text-white'
                  : isSelected
                    ? 'bg-accent/20 font-semibold text-accent'
                    : ''
              }`}
            >
              {day.getDate()}
            </span>
          )
          const dim = inMonth ? '' : 'opacity-35'

          if (compact) {
            return (
              <span key={day.toISOString()} className={`relative grid place-items-center ${dim}`}>
                {number}
                {birthday && <span aria-hidden className="absolute bottom-0 size-1 rounded-full bg-accent" />}
              </span>
            )
          }
          return (
            <button
              key={day.toISOString()}
              type="button"
              aria-pressed={isSelected}
              aria-label={day.toLocaleDateString(locale, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              onClick={() => onSelect?.(day)}
              className={`flex min-h-0 flex-col items-end gap-1 overflow-hidden border-r border-b border-separator p-1.5 text-left transition-colors duration-100 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${dim}`}
            >
              {number}
              {birthday && (
                <span className="w-full truncate rounded bg-accent/15 px-1.5 py-0.5 text-[11px] font-medium text-accent">
                  {t('calendar.birthday', { name: firstName })}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
