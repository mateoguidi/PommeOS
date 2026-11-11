import { bioAt, profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { useClock } from '@/core/useClock'
import { Avatar } from '@/ui/Avatar'

export default function About() {
  const { t, pick, language } = useT()
  const now = useClock(60_000)

  const details: [label: string, value: string][] = [
    [t('about.location'), profile.location],
    [t('common.email'), profile.email],
    [t('about.skills'), profile.skills.join(', ')],
  ]

  return (
    <article className="flex h-full flex-col items-center overflow-y-auto bg-titlebar px-6 pt-3 pb-4 text-center text-label">
      <Avatar className="size-28 text-4xl shadow-[0_6px_20px_rgb(0_0_0/0.18)]" />

      <h1 className="mt-5 text-[26px] leading-tight font-bold">{profile.name}</h1>
      <p className="text-[11px] text-label-secondary">{pick(profile.role)}</p>
      <p className="mt-3 max-w-64 text-[11px] leading-relaxed">{bioAt(now, language)}</p>

      <dl className="mt-5 grid w-full grid-cols-2 gap-x-2.5 gap-y-1 text-[11px]">
        {details.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-right font-semibold">{label}</dt>
            <dd className="text-left break-words text-label-secondary">{value}</dd>
          </div>
        ))}
      </dl>

      <a
        href={`mailto:${profile.email}`}
        className="mt-5 rounded-md bg-surface px-4 py-[3px] text-[13px] shadow-[0_0.5px_1.5px_rgb(0_0_0/0.25)] ring-[0.5px] ring-black/10 transition-colors duration-100 active:bg-black/5 dark:ring-white/15 dark:active:bg-white/15"
      >
        {t('about.contact')}
      </a>

      <p className="mt-auto pt-5 text-[10px] text-label-secondary">
        {t('about.rights', { year: now.getFullYear(), name: profile.name })}
      </p>
    </article>
  )
}
