import { profile } from '@/content/profile'
import { projects, type Project } from '@/content/projects'
import { appName, appsFor, desktopAppIds, getApp, type AppId } from '@/core/apps/registry'
import { format, pick } from '@/core/i18n'
import type { Language, OS } from '@/core/types'
import type { GlyphName } from '@/ui/Glyph'
import type { UserItem } from './store'

export interface Folder {
  kind: 'folder'
  id: string
  name: string
  children: Entry[]
  user?: true
}

export type Entry =
  | Folder
  | { kind: 'app'; id: string; name: string; appId: AppId }
  | { kind: 'document'; id: string; name: string; appId: AppId; extension: string }
  | { kind: 'project'; id: string; name: string; project: Project }
  | { kind: 'text'; id: string; name: string; content: string; user: true }

export interface Tree {
  sidebar: { folder: Folder; glyph: GlyphName }[]
  entries: Map<string, Entry>
  homeFolderId: string
}

function build(language: Language, os: OS): Tree {
  const appEntry = (appId: AppId): Entry => {
    const app = getApp(appId)
    return { kind: 'app', id: `app:${appId}`, name: pick(app ? appName(app, os) : appId, language), appId }
  }
  const resumeName = pick(profile.resumeUrl, language).split('/').pop() ?? 'resume.pdf'
  const folder = (id: string, key: Parameters<typeof format>[1], children: Entry[]): Folder => ({
    kind: 'folder',
    id,
    name: format(language, key),
    children,
  })

  const sidebar: Tree['sidebar'] = [
    { glyph: 'monitor', folder: folder('desktop', 'files.desktop', desktopAppIds.map(appEntry)) },
    {
      glyph: 'grid',
      folder: folder(
        'applications',
        'files.applications',
        appsFor(os)
          .filter((app) => app.listed !== false)
          .map((app) => appEntry(app.id as AppId)),
      ),
    },
    {
      glyph: 'folder',
      folder: folder(
        'projects',
        'files.projects',
        projects.map((project) => ({ kind: 'project', id: `project:${project.id}`, name: project.title, project })),
      ),
    },
    {
      glyph: 'document',
      folder: folder('documents', 'files.documents', [
        {
          kind: 'document',
          id: 'doc:resume',
          name: resumeName,
          appId: 'resume',
          extension: resumeName.split('.').pop() ?? '',
        },
      ]),
    },
    { glyph: 'trash', folder: folder('trash', 'files.trash', []) },
  ]

  return { sidebar, entries: index(sidebar), homeFolderId: sidebar[0].folder.id }
}

function index(sidebar: Tree['sidebar']): Tree['entries'] {
  const entries = new Map<string, Entry>()
  const add = (entry: Entry) => {
    entries.set(entry.id, entry)
    if (entry.kind === 'folder') entry.children.forEach(add)
  }
  sidebar.forEach(({ folder }) => add(folder))
  return entries
}

const trees = new Map<string, Tree>()

export function treeFor(language: Language, os: OS): Tree {
  const key = `${language}:${os}`
  let tree = trees.get(key)
  if (!tree) {
    tree = build(language, os)
    trees.set(key, tree)
  }
  return tree
}

export function withUserItems(tree: Tree, items: UserItem[]): Tree {
  if (items.length === 0) return tree
  const byParent = new Map<string, UserItem[]>()
  for (const item of items) byParent.set(item.parentId, [...(byParent.get(item.parentId) ?? []), item])
  const userChildren = (folderId: string): Entry[] => (byParent.get(folderId) ?? []).map(toEntry)
  const toEntry = (item: UserItem): Entry =>
    item.kind === 'folder'
      ? { kind: 'folder', id: item.id, name: item.name, children: userChildren(item.id), user: true }
      : { kind: 'text', id: item.id, name: item.name, content: item.content ?? '', user: true }
  const extend = (folder: Folder): Folder => ({
    ...folder,
    children: [...folder.children.map((e) => (e.kind === 'folder' ? extend(e) : e)), ...userChildren(folder.id)],
  })
  const sidebar = tree.sidebar.map((item) => ({ ...item, folder: extend(item.folder) }))
  return { ...tree, sidebar, entries: index(sidebar) }
}

export function kindLabel(entry: Entry, language: Language): string {
  switch (entry.kind) {
    case 'folder':
      return format(language, 'files.kind.folder')
    case 'app':
      return format(language, 'files.kind.app')
    case 'document':
      return format(language, 'files.kind.document', { ext: entry.extension.toUpperCase() })
    case 'project':
      return format(language, 'files.kind.project')
    case 'text':
      return format(language, 'files.kind.text')
  }
}
