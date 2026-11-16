import { useState, type FormEvent } from 'react'
import { profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { notify } from '@/core/notifications'
import { Glyph } from '@/ui/Glyph'

const gmailUrl = (subject: string, body: string) =>
  `https://mail.google.com/mail/?${new URLSearchParams({ view: 'cm', fs: '1', to: profile.email, su: subject, body })}`

const mailtoUrl = (subject: string, body: string) =>
  `mailto:${profile.email}?${new URLSearchParams({ subject, body }).toString().replace(/\+/g, '%20')}`

const fieldRow = 'flex items-center gap-2 border-b border-separator px-4 py-2 text-[13px]'
const fieldLabel = 'w-14 shrink-0 text-label-secondary'
const fieldInput = 'min-w-0 flex-1 bg-transparent outline-none select-text placeholder:text-label-secondary/70'

export default function Mail() {
  const { t } = useT()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [opened, setOpened] = useState(false)

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    window.open(gmailUrl(subject.trim(), body), '_blank', 'noopener,noreferrer')
    setOpened(true)
    notify({ appId: 'mail', title: t('notify.mailTitle'), body: t('notify.mailBody') })
  }

  return (
    <form onSubmit={send} className="flex h-full flex-col bg-surface text-label">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-separator bg-titlebar px-4">
        <h2 className="flex-1 truncate text-[13px] font-semibold">{subject.trim() || t('mail.newMessage')}</h2>
        <button
          type="submit"
          disabled={!body.trim()}
          className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 text-[13px] text-white transition-[filter,opacity] duration-100 hover:brightness-110 active:brightness-90 disabled:opacity-40 disabled:hover:brightness-100"
        >
          <Glyph name="send" className="size-3.5" />
          {t('mail.send')}
        </button>
      </div>

      <div className={fieldRow}>
        <span className={fieldLabel}>{t('mail.to')}</span>
        <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-accent">
          {profile.name} &lt;{profile.email}&gt;
        </span>
      </div>
      <label className={fieldRow}>
        <span className={fieldLabel}>{t('mail.subject')}</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className={fieldInput} />
      </label>
      <textarea
        aria-label={t('mail.body')}
        value={body}
        onChange={(e) => {
          setBody(e.target.value)
          setOpened(false)
        }}
        required
        className="min-h-0 flex-1 resize-none bg-surface px-4 py-3 text-[14px] leading-relaxed outline-none select-text"
      />

      <footer className="shrink-0 space-y-1 border-t border-separator px-4 py-2 text-[11px] text-label-secondary">
        {opened ? <p className="font-medium text-[#34c759]">{t('mail.opened')}</p> : <p>{t('mail.hint')}</p>}
        <a href={mailtoUrl(subject.trim(), body)} className="text-accent hover:underline">
          {t('mail.otherApp')}
        </a>
      </footer>
    </form>
  )
}
