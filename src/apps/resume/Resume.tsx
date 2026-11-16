import { useEffect, useState, type MouseEvent } from 'react'
import { profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { openUrl } from '@/core/links'

type Status = 'checking' | 'ready' | 'missing'

const fileNameOf = (url: string) => url.split('/').pop() ?? 'resume.pdf'

function useResumeStatus(url: string): Status {
  const [checked, setChecked] = useState<{ url: string; status: Status } | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { method: 'HEAD', signal: controller.signal })
      .then((res) =>
        setChecked({ url, status: res.ok && res.headers.get('content-type')?.includes('pdf') ? 'ready' : 'missing' }),
      )
      .catch(() => !controller.signal.aborted && setChecked({ url, status: 'missing' }))
    return () => controller.abort()
  }, [url])
  return checked?.url === url ? checked.status : 'checking'
}

async function download(e: MouseEvent<HTMLAnchorElement>, url: string) {
  e.preventDefault()
  try {
    const blob = await (await fetch(url)).blob()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = fileNameOf(url)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  } catch {
    openUrl(url)
  }
}

export default function Resume() {
  const { t, pick } = useT()
  const url = pick(profile.resumeUrl)
  const status = useResumeStatus(url)
  const save = (e: MouseEvent<HTMLAnchorElement>) => download(e, url)

  return (
    <div className="flex h-full flex-col bg-surface-secondary text-label">
      <div className="flex shrink-0 items-center gap-2 border-b border-separator bg-surface px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-[13px] text-label-secondary">{fileNameOf(url)}</span>
        {status === 'ready' && (
          <>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="rounded-md px-3 py-1 text-[13px] text-accent transition-colors duration-100 hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:active:bg-white/15"
            >
              {t('common.open')}
            </a>
            <a
              href={url}
              download
              onClick={save}
              className="rounded-md bg-accent px-3 py-1 text-[13px] text-white transition-[filter] duration-100 hover:brightness-110 active:brightness-90"
            >
              {t('resume.download')}
            </a>
          </>
        )}
      </div>

      {status === 'ready' && (
        <object
          key={url}
          data={url}
          type="application/pdf"
          aria-label={t('resume.label', { name: profile.name })}
          className="min-h-0 flex-1"
        >
          <div className="grid h-full place-items-center p-6 text-center text-sm text-label-secondary">
            <p>
              {t('resume.noViewer')}{' '}
              <a href={url} download onClick={save} className="text-accent">
                {t('resume.downloadInstead')}
              </a>
            </p>
          </div>
        </object>
      )}
      {status === 'missing' && (
        <p className="grid flex-1 place-items-center p-6 text-center text-sm text-label-secondary">
          {t('resume.missing')}
        </p>
      )}
    </div>
  )
}
