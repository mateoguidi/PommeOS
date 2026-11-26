import { pick, type Localized } from '@/core/i18n'
import type { GlyphName } from '@/ui/Glyph'
import { profile } from './profile'
import { projects } from './projects'

export interface LinkItem {
  title: Localized
  url: string
  detail?: string
  glyph?: GlyphName
}

interface LinkSection {
  title: Localized
  items: LinkItem[]
  tiles?: boolean
}

export const linkSections: LinkSection[] = [
  {
    title: { en: 'Favorites', fr: 'Favoris' },
    tiles: true,
    items: [
      { title: 'Portfolio', url: profile.links.portfolio },
      { title: 'GitHub', url: profile.links.github },
      { title: 'LinkedIn', url: profile.links.linkedin },
      { title: { en: 'Email', fr: 'E-mail' }, url: `mailto:${profile.email}`, glyph: 'mail' },
      { title: { en: 'CV (English)', fr: 'CV (anglais)' }, url: pick(profile.resumeUrl, 'en'), glyph: 'document' },
      { title: { en: 'CV (French)', fr: 'CV (français)' }, url: pick(profile.resumeUrl, 'fr'), glyph: 'document' },
    ],
  },
  {
    title: { en: 'Live projects', fr: 'Projets en ligne' },
    items: projects
      .filter((p) => p.url && p.url !== profile.links.portfolio)
      .map((p) => ({ title: p.title, url: p.url as string })),
  },
  {
    title: { en: 'Repositories', fr: 'Dépôts' },
    items: projects.filter((p) => p.repo).map((p) => ({ title: p.title, url: p.repo as string })),
  },
]
