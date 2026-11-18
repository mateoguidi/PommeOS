import { profile } from '@/content/profile'
import type { Language } from '@/core/types'

export const weekStart = (language: Language) => (language === 'fr' ? 1 : 0)

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

export function monthGrid(month: Date, firstWeekday: number): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() - firstWeekday + 7) % 7
  return Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - offset + i))
}

export function weekdayNames(locale: string, firstWeekday: number, width: 'narrow' | 'short') {
  return Array.from({ length: 7 }, (_, i) =>
    new Date(2023, 0, 1 + ((firstWeekday + i) % 7)).toLocaleDateString(locale, { weekday: width }),
  )
}

export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)
export const addMonths = (date: Date, count: number) => new Date(date.getFullYear(), date.getMonth() + count, 1)

export function isBirthday(date: Date) {
  if (!profile.birthDate) return false
  const [, month, day] = profile.birthDate.split('-').map(Number)
  return date.getMonth() + 1 === month && date.getDate() === day
}
