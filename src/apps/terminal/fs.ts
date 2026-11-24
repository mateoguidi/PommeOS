import { currentLanguage } from '@/core/i18n'
import { isTrashed, splitExtension, TRASH_ID, uniqueName, useFiles } from '@/apps/files/store'
import { treeFor, withUserItems, type Entry } from '@/apps/files/tree'

export const HOME = '~'

const homeNames: Record<string, string> = {
  desktop: 'Desktop',
  applications: 'Applications',
  projects: 'Projects',
  documents: 'Documents',
  trash: '.Trash',
}

export interface Node {
  id: string
  name: string
  isDir: boolean
  entry: Entry | null
}

const homeNode: Node = { id: HOME, name: HOME, isDir: true, entry: null }

const tree = () => withUserItems(treeFor(currentLanguage(), 'macos'), useFiles.getState().items)

function nameOf(entry: Entry): string {
  if (homeNames[entry.id]) return homeNames[entry.id]
  if (entry.kind === 'app') return `${entry.name}.app`
  if (entry.kind === 'project') return entry.project.id
  return entry.name
}

const toNode = (entry: Entry): Node => ({ id: entry.id, name: nameOf(entry), isDir: entry.kind === 'folder', entry })

export function nodeById(id: string): Node {
  if (id === HOME) return homeNode
  const entry = tree().entries.get(id)
  return entry ? toNode(entry) : homeNode
}

export function list(dirId: string): Node[] {
  const { entries, sidebar } = tree()
  if (dirId === HOME) return sidebar.map(({ folder }) => toNode(folder))
  const dir = entries.get(dirId)
  return dir?.kind === 'folder' ? dir.children.map(toNode) : []
}

function parentOf(id: string): string {
  if (id === HOME || homeNames[id]) return HOME
  return useFiles.getState().items.find((i) => i.id === id)?.parentId ?? HOME
}

export function resolve(path: string, cwd: string): Node | null {
  let node = path.startsWith('~') || path.startsWith('/') ? homeNode : nodeById(cwd)
  for (const part of path.replace(/^~/, '').split('/').filter(Boolean)) {
    if (part === '.') continue
    if (part === '..') {
      node = nodeById(parentOf(node.id))
      continue
    }
    if (!node.isDir) return null
    const next = list(node.id).find((n) => n.name.toLowerCase() === part.toLowerCase())
    if (!next) return null
    node = next
  }
  return node
}

export function pathOf(id: string): string {
  const names: string[] = []
  for (let current = id, depth = 0; current !== HOME && depth < 64; current = parentOf(current), depth++) {
    names.unshift(nodeById(current).name)
  }
  return [HOME, ...names].join('/')
}

export function splitPath(path: string, cwd: string): { dir: Node | null; base: string } {
  const trimmed = path.replace(/\/+$/, '')
  const slash = trimmed.lastIndexOf('/')
  if (slash < 0) return { dir: nodeById(cwd), base: trimmed }
  return { dir: resolve(trimmed.slice(0, slash) || '/', cwd), base: trimmed.slice(slash + 1) }
}

export function writable(dir: Node): boolean {
  const { items } = useFiles.getState()
  return dir.isDir && dir.id !== HOME && dir.id !== TRASH_ID && !isTrashed(items, dir.id)
}

export const isUserNode = (node: Node) => node.id.startsWith('user:')

export function ensureTextFile(path: string, cwd: string): Node | null {
  const existing = resolve(path, cwd)
  if (existing) return existing.entry?.kind === 'text' ? existing : null
  const { dir, base } = splitPath(path, cwd)
  if (!dir || !base || !writable(dir)) return null
  const id = useFiles.getState().create('text', dir.id, base)
  return nodeById(id)
}

export function freeName(dirId: string, base: string, isFile: boolean): string {
  const taken = list(dirId).map((n) => n.name)
  const [stem, extension] = splitExtension(base, isFile)
  return uniqueName(stem, taken, extension)
}

export function tokenize(line: string): string[] {
  const words: string[] = []
  let word = ''
  let quote: '"' | "'" | null = null
  let started = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) {
      if (c === quote) quote = null
      else word += c
    } else if (c === '"' || c === "'") {
      quote = c
      started = true
    } else if (c === '\\' && i + 1 < line.length) {
      word += line[++i]
      started = true
    } else if (/\s/.test(c)) {
      if (started) words.push(word)
      word = ''
      started = false
    } else if (c === '>') {
      if (started) words.push(word)
      words.push(line[i + 1] === '>' ? (i++, '>>') : '>')
      word = ''
      started = false
    } else {
      word += c
      started = true
    }
  }
  if (started) words.push(word)
  return words
}
