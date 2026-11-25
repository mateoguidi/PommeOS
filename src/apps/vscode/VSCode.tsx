import { useState } from 'react'
import { projects } from '@/content/projects'
import { useT } from '@/core/i18n'
import { Glyph } from '@/ui/Glyph'

const repos = projects
  .filter((p) => p.repo?.startsWith('https://github.com/'))
  .map((p) => ({ title: p.title, path: new URL(p.repo as string).pathname.replace(/^\/|\/$/g, '') }))

export default function VSCode() {
  const { t } = useT()
  const [path, setPath] = useState(repos[0]?.path ?? '')

  return (
    <div className="flex h-full flex-col bg-[#1e1e1e] text-[#cccccc]">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-black/40 bg-[#252526] px-3 text-[13px]">
        <Glyph name="code" className="size-4 text-[#3ea6ff]" />
        <label htmlFor="vscode-repo" className="sr-only">
          {t('vscode.repo')}
        </label>
        <select
          id="vscode-repo"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          className="min-w-0 rounded bg-[#3c3c3c] px-2 py-0.5 text-[13px] text-[#cccccc] outline-none focus:ring-1 focus:ring-[#3ea6ff]"
        >
          {repos.map((repo) => (
            <option key={repo.path} value={repo.path}>
              {repo.title} — {repo.path}
            </option>
          ))}
        </select>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => window.open(`https://github.com/${path}`, '_blank', 'noopener,noreferrer')}
          className="flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors duration-100 hover:bg-white/10 active:bg-white/15"
        >
          <Glyph name="external" className="size-3.5" />
          {t('vscode.openOnGitHub')}
        </button>
      </div>
      <iframe
        key={path}
        src={`https://github1s.com/${path}`}
        title={`VS Code — ${path}`}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
        className="min-h-0 flex-1 border-0"
      />
    </div>
  )
}
