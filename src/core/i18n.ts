import { useEffect } from 'react'
import { messages, type MessageKey } from './messages'
import { useSettings } from './store/settings'
import type { Language } from './types'

export const languages: { value: Language; label: string; short: string }[] = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'fr', label: 'Français', short: 'FR' },
]

export type Localized<T = string> = T | Record<Language, T>

export function pick<T>(value: Localized<T>, language: Language): T {
  return typeof value === 'object' && value !== null && 'en' in value && 'fr' in value
    ? (value as Record<Language, T>)[language]
    : (value as T)
}

export const localeOf = (language: Language) => (language === 'fr' ? 'fr-FR' : 'en-US')

type Vars = Record<string, string | number>

export function format(language: Language, key: MessageKey, vars?: Vars) {
  const text = messages[language][key]
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match)) : text
}

export const currentLanguage = () => useSettings.getState().language

export const t = (key: MessageKey, vars?: Vars) => format(currentLanguage(), key, vars)

export function useT() {
  const language = useSettings((s) => s.language)
  return {
    language,
    locale: localeOf(language),
    t: (key: MessageKey, vars?: Vars) => format(language, key, vars),
    pick: <T>(value: Localized<T>) => pick(value, language),
  }
}

export function useApplyLanguage() {
  const language = useSettings((s) => s.language)
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
}
