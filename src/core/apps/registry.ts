import { lazy } from 'react'
import type { OS } from '../types'
import type { AppDefinition } from './types'

const both = ['macos', 'ios'] as const

export const apps = [
  {
    id: 'files',
    name: 'Finder',
    iosName: { en: 'Files', fr: 'Fichiers' },
    icon: { background: 'linear-gradient(180deg, #eef6ff, #a9d1ff)', glyph: 'drawer', color: '#1f6fe0' },
    component: lazy(() => import('@/apps/files/Files')),
    platforms: both,
    dock: both,
    window: { width: 860, height: 520, minWidth: 560, minHeight: 340 },
  },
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
  {
    id: 'resume',
    name: { en: 'Resume', fr: 'CV' },
    icon: { background: 'linear-gradient(180deg, #f5f5f7, #c9ccd3)', glyph: 'document', color: '#5b5f66' },
    component: lazy(() => import('@/apps/resume/Resume')),
    platforms: both,
    dock: ['macos'],
    window: { width: 620, height: 760, minWidth: 420, minHeight: 400 },
  },
  {
    id: 'mail',
    name: 'Mail',
    icon: { background: 'linear-gradient(180deg, #5ab8ff, #1a73e8)', glyph: 'send' },
    component: lazy(() => import('@/apps/mail/Mail')),
    platforms: both,
    dock: both,
    window: { width: 620, height: 520, minWidth: 420, minHeight: 360 },
  },
  {
    id: 'notes',
    name: 'Notes',
    icon: { background: 'linear-gradient(180deg, #fff3b0, #ffd23f)', glyph: 'note', color: '#7a5b00' },
    component: lazy(() => import('@/apps/notes/Notes')),
    platforms: both,
    dock: ['macos'],
    window: { width: 760, height: 500, minWidth: 480, minHeight: 320 },
  },
  {
    id: 'calendar',
    name: { en: 'Calendar', fr: 'Calendrier' },
    icon: { background: 'linear-gradient(180deg, #ffffff, #e9e9ee)', glyph: 'calendar', color: '#ff3b30' },
    component: lazy(() => import('@/apps/calendar/Calendar')),
    platforms: both,
    dock: ['macos'],
    window: { width: 820, height: 560, minWidth: 520, minHeight: 400 },
  },
  {
    id: 'photos',
    name: 'Photos',
    icon: { background: 'linear-gradient(180deg, #ffffff, #eef0f4)', glyph: 'image', color: '#ff2d55' },
    component: lazy(() => import('@/apps/photos/Photos')),
    platforms: both,
    dock: ['macos'],
    window: { width: 900, height: 600, minWidth: 520, minHeight: 380 },
  },
  {
    id: 'games',
    name: { en: 'Games', fr: 'Jeux' },
    icon: { background: 'linear-gradient(180deg, #5f5f6b, #26262d)', glyph: 'gamepad' },
    component: lazy(() => import('@/apps/games/Games')),
    platforms: both,
    dock: ['macos'],
    window: { width: 1000, height: 680, minWidth: 560, minHeight: 420 },
  },
  {
    id: 'textedit',
    name: 'TextEdit',
    icon: { background: 'linear-gradient(180deg, #ffffff, #dfe3ea)', glyph: 'pen', color: '#3b5bdb' },
    component: lazy(() => import('@/apps/textedit/TextEdit')),
    platforms: both,
    dock: [],
    window: { width: 620, height: 480, minWidth: 380, minHeight: 280 },
  },
  {
    id: 'calculator',
    name: { en: 'Calculator', fr: 'Calculette' },
    icon: { background: 'linear-gradient(180deg, #5a5a60, #1c1c1e)', glyph: 'calculator', color: '#ff9f0a' },
    component: lazy(() => import('@/apps/calculator/Calculator')),
    platforms: both,
    dock: [],
    window: { width: 240, height: 400, resizable: false, minimalTitlebar: true },
  },
  {
    id: 'weather',
    name: { en: 'Weather', fr: 'Météo' },
    icon: { background: 'linear-gradient(180deg, #5ab4ff, #1f6fd8)', glyph: 'cloudSun' },
    component: lazy(() => import('@/apps/weather/Weather')),
    platforms: both,
    dock: [],
    window: { width: 420, height: 560, minWidth: 340, minHeight: 440 },
  },
  {
    id: 'terminal',
    name: 'Terminal',
    icon: { background: 'linear-gradient(180deg, #4a4a4f, #1c1c1e)', glyph: 'terminal' },
    component: lazy(() => import('@/apps/terminal/Terminal')),
    platforms: ['macos'],
    dock: ['macos'],
    window: { width: 640, height: 400, minWidth: 360, minHeight: 220 },
  },
  {
    id: 'vscode',
    name: 'VS Code',
    icon: { background: 'linear-gradient(180deg, #3ea6ff, #0065c2)', glyph: 'code' },
    component: lazy(() => import('@/apps/vscode/VSCode')),
    platforms: ['macos'],
    dock: ['macos'],
    window: { width: 1100, height: 700, minWidth: 600, minHeight: 400 },
  },
  {
    id: 'safari',
    name: 'Safari',
    icon: { background: 'linear-gradient(180deg, #8fe3ff, #1a8cff)', glyph: 'compass' },
    component: lazy(() => import('@/apps/safari/Safari')),
    platforms: both,
    dock: both,
    window: { width: 1000, height: 640, minWidth: 480, minHeight: 360 },
  },
  {
    id: 'settings',
    name: { en: 'Settings', fr: 'Réglages' },
    icon: { background: 'linear-gradient(180deg, #b7bcc6, #6e737d)', glyph: 'sliders' },
    component: lazy(() => import('@/apps/settings/Settings')),
    platforms: both,
    dock: both,
    window: { width: 600, height: 460, minWidth: 460, minHeight: 360, resizable: false },
  },
  {
    id: 'trash',
    name: { en: 'Trash', fr: 'Corbeille' },
    icon: { background: 'linear-gradient(180deg, #f2f3f5, #c9ccd3)', glyph: 'trash', color: '#5b5f66' },
    component: lazy(() => import('@/apps/trash/Trash')),
    platforms: ['macos'],
    dock: ['macos'],
    listed: false,
    window: { width: 720, height: 440, minWidth: 560, minHeight: 340 },
  },
] as const satisfies readonly AppDefinition[]

export type AppId = (typeof apps)[number]['id']

const registry: readonly AppDefinition[] = apps

export const desktopAppIds: readonly AppId[] = ['resume']

export const getApp = (id: AppId): AppDefinition | undefined => registry.find((app) => app.id === id)

export const appsFor = (os: OS) => registry.filter((app) => app.platforms.includes(os))

export const dockAppsFor = (os: OS) => registry.filter((app) => app.dock.includes(os))

export const appName = (app: AppDefinition, os: OS) => (os === 'ios' && app.iosName) || app.name
