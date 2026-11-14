import type { ReactNode } from 'react'
import { languages, useT } from '@/core/i18n'
import { useSettings } from '@/core/store/settings'
import { useResolvedTheme } from '@/core/theme'
import type { OSOverride, ThemePreference } from '@/core/types'
import { getWallpaperBackground, wallpapers } from '@/core/wallpapers'
import { Segmented } from '@/ui/Segmented'

const osOptions = [
  { value: 'auto', label: 'Auto' },
  { value: 'macos', label: 'macOS' },
  { value: 'ios', label: 'iOS' },
] as const satisfies readonly { value: OSOverride; label: string }[]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-xs font-medium text-label-secondary uppercase">{title}</h2>
      <div className="rounded-xl bg-surface p-3">{children}</div>
    </section>
  )
}

export default function Settings() {
  const {
    theme,
    wallpaperId,
    osOverride,
    language,
    sounds,
    setTheme,
    setWallpaper,
    setOSOverride,
    setLanguage,
    setSounds,
  } = useSettings()
  const resolvedTheme = useResolvedTheme()
  const { t, pick } = useT()

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: 'auto', label: t('settings.auto') },
    { value: 'light', label: t('settings.light') },
    { value: 'dark', label: t('settings.dark') },
  ]

  return (
    <div className="h-full space-y-5 overflow-y-auto bg-surface-secondary p-4 text-label">
      <Section title={t('settings.appearance')}>
        <Segmented label={t('settings.appearance')} value={theme} options={themeOptions} onChange={setTheme} />
      </Section>
      <Section title={t('settings.wallpaper')}>
        <div className="flex gap-3">
          {wallpapers.map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={w.id === wallpaperId}
              onClick={() => setWallpaper(w.id)}
              className="group flex flex-col items-center gap-1 text-xs"
            >
              <span
                className="h-14 w-20 rounded-lg ring-accent ring-offset-2 ring-offset-surface transition-transform duration-150 group-hover:scale-105 group-active:scale-95 [[aria-pressed=true]>&]:ring-2"
                style={{ background: getWallpaperBackground(w.id, resolvedTheme) }}
              />
              {pick(w.name)}
            </button>
          ))}
        </div>
      </Section>
      <Section title={t('settings.language')}>
        <Segmented label={t('settings.language')} value={language} options={languages} onChange={setLanguage} />
      </Section>
      <Section title={t('settings.sounds')}>
        <Segmented
          label={t('settings.sounds')}
          value={sounds ? 'on' : 'off'}
          options={[
            { value: 'on', label: t('common.on') },
            { value: 'off', label: t('common.off') },
          ]}
          onChange={(value) => setSounds(value === 'on')}
        />
      </Section>
      <Section title={t('settings.interface')}>
        <Segmented label={t('settings.interface')} value={osOverride} options={osOptions} onChange={setOSOverride} />
      </Section>
    </div>
  )
}
