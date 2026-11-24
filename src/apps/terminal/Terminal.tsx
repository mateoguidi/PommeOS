import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { bioAt, profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { appsFor, type AppId } from '@/core/apps/registry'
import { currentLanguage, localeOf, pick, t, type Localized } from '@/core/i18n'
import { openUrl } from '@/core/links'
import { useDesktop } from '@/shells/macos/store'
import { moveToTrash, openItem, revealInFinder, TRASH_ID, useFiles } from '@/apps/files/store'
import {
  ensureTextFile,
  freeName,
  HOME,
  isUserNode,
  list,
  pathOf,
  resolve,
  splitPath,
  tokenize,
  writable,
  type Node,
} from './fs'

const tones = {
  green: 'text-[#7ee787]',
  blue: 'text-[#79c0ff]',
  cyan: 'text-[#56d4dd]',
  magenta: 'text-[#d2a8ff]',
  yellow: 'text-[#e3b341]',
  red: 'text-[#ff7b72]',
  muted: 'text-[#8b949e]',
  bold: 'font-bold',
}
type Tone = keyof typeof tones

type Segment = string | { text: string; tone: Tone[] }
const paint = (text: string, ...tone: Tone[]): Segment => ({ text, tone })

interface Line {
  id: number
  segments: Segment[]
  input?: boolean
  cwd?: string
}

const user = profile.name.toLowerCase().replace(/\s+/g, '')
const apps = appsFor('macos')
const commands = ['help', 'whoami', 'ls', 'cd', 'pwd', 'mkdir', 'touch', 'cat', 'echo', 'mv', 'rm', 'open', 'clear']

const helpRows = [
  ['whoami', '', 'term.help.whoami'],
  ['ls', '[path]', 'term.help.ls'],
  ['cd', '[path]', 'term.help.cd'],
  ['pwd', '', 'term.help.pwd'],
  ['mkdir', '<name>', 'term.help.mkdir'],
  ['touch', '<name>', 'term.help.touch'],
  ['cat', '<file>', 'term.help.cat'],
  ['echo', '<text> [> file]', 'term.help.echo'],
  ['mv', '<from> <to>', 'term.help.mv'],
  ['rm', '[-r] <path>', 'term.help.rm'],
  ['open', '<app|url|path>', 'term.help.open'],
  ['clear', '', 'term.help.clear'],
  ['help', '', 'term.help.help'],
] as const

function template(text: string, slots: Record<string, Segment>): Segment[] {
  return text.split(/(\{\w+\})/).map((part) => slots[part.slice(1, -1)] ?? part)
}

const namesOf = (name: Localized) =>
  (typeof name === 'string' ? [name] : Object.values(name)).map((n) => n.toLowerCase())

const appList = (): Segment[] => apps.flatMap((a, i) => [i === 0 ? '' : ', ', paint(a.id, 'cyan')])

const error = (text: string): Segment[] => [paint(text, 'red')]

const listed = (node: Node): Segment => (node.isDir ? paint(`${node.name}/`, 'blue', 'bold') : node.name)

function run(line: string, cwd: string): { output: Segment[] | null; cwd: string } {
  const [command = '', ...args] = tokenize(line.trim())
  const arg = args.join(' ').toLowerCase()
  const language = currentLanguage()
  const out = (output: Segment[] | null) => ({ output, cwd })
  const notFound = (path: string) => error(t('term.noSuchFile', { cmd: command, path }))
  const flags = args.filter((a) => /^-\w+$/.test(a)).join('')
  const paths = args.filter((a) => !/^-\w+$/.test(a))

  switch (command) {
    case 'pwd':
      return out([pathOf(cwd)])
    case 'cd': {
      const target = resolve(paths[0] ?? HOME, cwd)
      if (!target) return out(notFound(paths[0]))
      if (!target.isDir) return out(error(t('term.notDir', { cmd: command, path: paths[0] })))
      return { output: [], cwd: target.id }
    }
    case 'ls': {
      const target = resolve(paths[0] ?? '.', cwd)
      if (!target) return out(notFound(paths[0]))
      if (!target.isDir) return out([target.name])
      if (target.id === 'projects') {
        return out(
          projects.flatMap((p, i) => [
            i === 0 ? '' : '\n',
            paint(p.id.padEnd(20), 'cyan'),
            ' ',
            paint(String(p.year), 'yellow'),
            `  ${p.title}`,
          ]),
        )
      }
      const nodes = list(target.id).filter((n) => flags.includes('a') || !n.name.startsWith('.'))
      return out(nodes.flatMap((n, i) => [i === 0 ? '' : '    ', listed(n)]))
    }
    case 'mkdir':
    case 'touch': {
      if (!paths.length) return out(error(t('term.missing', { cmd: command })))
      const lines: Segment[] = []
      for (const path of paths) {
        const existing = resolve(path, cwd)
        if (existing) {
          if (command === 'mkdir') lines.push(...error(t('term.exists', { cmd: command, path })), '\n')
          continue
        }
        const { dir, base } = splitPath(path, cwd)
        if (!dir) lines.push(...notFound(path), '\n')
        else if (!writable(dir) || !base) lines.push(...error(t('term.readOnly', { cmd: command, path })), '\n')
        else useFiles.getState().create(command === 'mkdir' ? 'folder' : 'text', dir.id, base)
      }
      return out(lines.slice(0, -1))
    }
    case 'cat': {
      if (!paths.length) return out(error(t('term.missing', { cmd: command })))
      const target = resolve(paths[0], cwd)
      if (!target) return out(notFound(paths[0]))
      if (target.isDir) return out(error(t('term.isDir', { cmd: command, path: paths[0] })))
      if (target.entry?.kind !== 'text') return out(error(t('term.binary', { cmd: command, path: paths[0] })))
      return out([target.entry.content])
    }
    case 'echo': {
      const redirect = args.findIndex((a) => a === '>' || a === '>>')
      if (redirect < 0) return out([args.join(' ')])
      const path = args[redirect + 1]
      if (!path) return out(error(t('term.missing', { cmd: command })))
      const file = ensureTextFile(path, cwd)
      if (!file || file.entry?.kind !== 'text') return out(error(t('term.readOnly', { cmd: command, path })))
      const text = args.slice(0, redirect).join(' ')
      const before = args[redirect] === '>>' && file.entry.content ? `${file.entry.content}\n` : ''
      useFiles.getState().write(file.id, before + text)
      return out([])
    }
    case 'mv': {
      if (paths.length < 2) return out(error(t('term.missing', { cmd: command })))
      const [from, to] = paths
      const source = resolve(from, cwd)
      if (!source) return out(notFound(from))
      if (!isUserNode(source)) return out(error(t('term.readOnly', { cmd: command, path: from })))
      const { move, rename } = useFiles.getState()
      const into = resolve(to, cwd)
      if (into?.isDir) {
        if (!writable(into) && into.id !== TRASH_ID) return out(error(t('term.readOnly', { cmd: command, path: to })))
        move([source.id], into.id)
        return out([])
      }
      if (into) return out(error(t('term.exists', { cmd: command, path: to })))
      const { dir, base } = splitPath(to, cwd)
      if (!dir || !base) return out(notFound(to))
      if (!writable(dir)) return out(error(t('term.readOnly', { cmd: command, path: to })))
      move([source.id], dir.id)
      rename(source.id, freeName(dir.id, base, !source.isDir))
      return out([])
    }
    case 'rm': {
      if (!paths.length) return out(error(t('term.missing', { cmd: command })))
      const lines: Segment[] = []
      for (const path of paths) {
        const target = resolve(path, cwd)
        if (!target) lines.push(...notFound(path), '\n')
        else if (!isUserNode(target)) lines.push(...error(t('term.readOnly', { cmd: command, path })), '\n')
        else if (target.isDir && !flags.includes('r'))
          lines.push(...error(t('term.isDir', { cmd: command, path })), '\n')
        else if (useFiles.getState().items.find((i) => i.id === target.id)?.parentId === TRASH_ID)
          useFiles.getState().remove([target.id])
        else {
          moveToTrash([target.id])
          lines.push(paint(t('term.trashed', { name: target.name }), 'muted'), '\n')
        }
      }
      return out(lines.slice(0, -1))
    }
  }
  return out(runOther(command, args, arg, language, cwd))
}

function runOther(
  command: string,
  args: string[],
  arg: string,
  language: ReturnType<typeof currentLanguage>,
  cwd: string,
): Segment[] | null {
  switch (command) {
    case '':
      return []
    case 'help':
      return [
        paint(t('term.commands'), 'yellow', 'bold'),
        ...helpRows.flatMap(([name, params, description]) => [
          '\n  ',
          paint(name, 'cyan'),
          ' ',
          paint(params.padEnd(15 - name.length), 'magenta'),
          paint(t(description), 'muted'),
        ]),
      ]
    case 'clear':
      return null
    case 'whoami':
      return [
        paint(profile.name, 'green', 'bold'),
        '\n',
        paint(pick(profile.role, language), 'blue'),
        paint(' · ', 'muted'),
        paint(profile.location, 'blue'),
        `\n\n${bioAt(new Date(), language)}`,
      ]
    case 'open': {
      if (arg === '')
        return [
          paint(t('term.usage'), 'yellow'),
          ' open <app|url|path>\n',
          paint(t('term.apps'), 'yellow'),
          ' ',
          ...appList(),
        ]
      const node = resolve(args[0], cwd)
      const entry = node?.entry
      if (node && entry) {
        if (entry.kind === 'folder' || entry.kind === 'text') openItem(entry)
        else if (entry.kind === 'app' || entry.kind === 'document') useDesktop.getState().open(entry.appId)
        else if (entry.kind === 'project') {
          const link = entry.project.url ?? entry.project.repo
          if (link) openUrl(link)
          else revealInFinder('projects')
        }
        return [paint(t('term.opening', { name: node.name }), 'muted')]
      }
      if (node) {
        useDesktop.getState().open('files')
        return [paint(t('term.opening', { name: 'Finder' }), 'muted')]
      }
      const name = arg.replace(/\.(pdf|app)$/, '')
      const app = apps.find((a) => a.id === name || namesOf(a.name).includes(name))
      if (!app && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(args[0])) {
        const url = /^https?:\/\//i.test(args[0]) ? args[0] : `https://${args[0]}`
        openUrl(url)
        return [paint(t('term.opening', { name: url }), 'muted')]
      }
      if (!app) return [paint(t('term.noSuchApp', { name: args.join(' ') }), 'red'), t('term.try'), ...appList()]
      useDesktop.getState().open(app.id as AppId)
      return [paint(t('term.opening', { name: pick(app.name, language) }), 'muted')]
    }
    default:
      return [
        paint(t('term.notFound'), 'red'),
        paint(command, 'red', 'bold'),
        '\n',
        ...template(t('term.seeHelp'), { help: paint('help', 'cyan') }),
      ]
  }
}

function highlight(text: string): Segment[] {
  const match = /^(\s*)(\S+)(.*)$/s.exec(text)
  if (!match) return [text]
  const [, lead, command, rest] = match
  return [lead, paint(command, commands.includes(command) ? 'green' : 'red'), paint(rest, 'magenta')]
}

function Segments({ segments }: { segments: Segment[] }) {
  return segments.map((s, i) =>
    typeof s === 'string' ? (
      s
    ) : (
      <span key={i} className={s.tone.map((t) => tones[t]).join(' ')}>
        {s.text}
      </span>
    ),
  )
}

function Prompt({ cwd }: { cwd: string }) {
  const folder = cwd === HOME ? HOME : (pathOf(cwd).split('/').pop() ?? HOME)
  return (
    <>
      <span className="font-bold text-[#7ee787]">{user}</span>
      <span className="text-[#7ee787]">@pommeos</span> <span className="font-bold text-[#79c0ff]">{folder}</span> %{' '}
    </>
  )
}

const LAST_LOGIN_KEY = 'pommeos:last-login'

function readLastLogin(): Date {
  try {
    const saved = Number(localStorage.getItem(LAST_LOGIN_KEY))
    if (saved > 0) return new Date(saved)
  } catch {}
  return new Date()
}

function formatLogin(date: Date): string {
  const language = currentLanguage()
  const part = (options: Intl.DateTimeFormatOptions) => date.toLocaleString(localeOf(language), options)
  const time = date.toLocaleTimeString('en-GB', { hour12: false })
  const weekday = part({ weekday: 'short' })
  const month = part({ month: 'short' })
  return language === 'fr'
    ? `${weekday} ${date.getDate()} ${month} ${time}`
    : `${weekday} ${month} ${String(date.getDate()).padStart(2, ' ')} ${time}`
}

export default function Terminal() {
  const [lines, setLines] = useState<Line[]>(() => [
    {
      id: 0,
      segments: [
        paint(t('term.lastLogin', { date: formatLogin(readLastLogin()) }), 'muted'),
        '\n',
        ...template(t('term.getStarted'), { help: paint('help', 'cyan') }),
      ],
    },
  ])
  const [value, setValue] = useState('')
  const [cwd, setCwd] = useState(HOME)
  const [history, setHistory] = useState<string[]>([])
  const [cursor, setCursor] = useState(0)
  const nextId = useRef(1)
  const input = useRef<HTMLInputElement>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
    try {
      localStorage.setItem(LAST_LOGIN_KEY, String(Date.now()))
    } catch {}
  }, [])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [lines])

  const submit = () => {
    const { output, cwd: next } = run(value, cwd)
    setCwd(next)
    if (output === null) {
      setLines([])
    } else {
      const echoed: Line = { id: nextId.current++, segments: highlight(value), input: true, cwd }
      setLines((prev) =>
        output.length ? [...prev, echoed, { id: nextId.current++, segments: output }] : [...prev, echoed],
      )
    }
    const nextHistory = value.trim() ? [...history, value] : history
    setHistory(nextHistory)
    setCursor(nextHistory.length)
    setValue('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      submit()
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const next = Math.min(history.length, Math.max(0, cursor + (e.key === 'ArrowUp' ? -1 : 1)))
      setCursor(next)
      setValue(history[next] ?? '')
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  const typedCommand = value.trim().split(/\s+/)[0]

  return (
    <div
      onClick={() => window.getSelection()?.isCollapsed !== false && input.current?.focus()}
      className="h-full cursor-(--cursor-text) overflow-auto bg-[#1c1c1e] p-3 font-mono text-[13px] leading-snug text-[#e5e5e5] select-text"
    >
      {lines.map((line) => (
        <pre key={line.id} className="font-[inherit] break-words whitespace-pre-wrap">
          {line.input && <Prompt cwd={line.cwd ?? HOME} />}
          <Segments segments={line.segments} />
        </pre>
      ))}
      <div ref={bottom} className="flex">
        <label htmlFor="terminal-input" className="whitespace-pre">
          <Prompt cwd={cwd} />
        </label>
        <input
          ref={input}
          id="terminal-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className={`min-w-0 flex-1 bg-transparent caret-[#e5e5e5] outline-none ${
            commands.includes(typedCommand) ? 'text-[#7ee787]' : ''
          }`}
        />
      </div>
    </div>
  )
}
