import { lazy } from 'react'
import type { OS } from '../types'
import type { AppDefinition } from './types'

const both = ['macos', 'ios'] as const

export const apps = [
  {
    id: 'about',
    name: { en: 'About Me', fr: 'À propos' },
    icon: { background: 'linear-gradient(180deg, #ffb36b, #ff6b4a)', glyph: 'user' },
    component: lazy(() => import('@/apps/about/About')),
    platforms: both,
    dock: [],
    window: { width: 320, height: 580, resizable: false, minimalTitlebar: true },
    listed: false,
  },
] as const satisfies readonly AppDefinition[]

export type AppId = (typeof apps)[number]['id']

const registry: readonly AppDefinition[] = apps

export const desktopAppIds: readonly AppId[] = []

export const getApp = (id: AppId): AppDefinition | undefined => registry.find((app) => app.id === id)

export const appsFor = (os: OS) => registry.filter((app) => app.platforms.includes(os))

export const dockAppsFor = (os: OS) => registry.filter((app) => app.dock.includes(os))

export const appName = (app: AppDefinition, os: OS) => (os === 'ios' && app.iosName) || app.name
