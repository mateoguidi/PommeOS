import type { ComponentType, LazyExoticComponent } from 'react'
import type { Localized } from '@/core/i18n'
import type { GlyphName } from '@/ui/Glyph'
import type { OS } from '../types'

interface MacWindowConfig {
  width: number
  height: number
  minWidth?: number
  minHeight?: number
  resizable?: boolean
  minimalTitlebar?: boolean
}

export interface AppDefinition {
  id: string
  name: Localized
  iosName?: Localized
  icon: { background: string; glyph: GlyphName; color?: string }
  component?: LazyExoticComponent<ComponentType>
  href?: string
  platforms: readonly OS[]
  dock: readonly OS[]
  window?: MacWindowConfig
  listed?: boolean
}
