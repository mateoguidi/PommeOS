import type { AppId } from '@/core/apps/registry'
import { DOCK_RESERVE, MENU_BAR_HEIGHT, type WindowState } from './store'

export type TileTarget = 'left' | 'right' | 'max'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

interface Viewport {
  width: number
  height: number
}

const desktopHeight = (viewport: Viewport) => viewport.height - MENU_BAR_HEIGHT - DOCK_RESERVE

export function displayRect(
  win: Pick<WindowState, 'x' | 'y' | 'width' | 'height' | 'maximized' | 'snap'>,
  viewport: Viewport,
): Rect {
  const height = desktopHeight(viewport)
  if (win.maximized) return { x: 0, y: 0, width: viewport.width, height }
  if (win.snap) {
    const width = Math.round(viewport.width / 2)
    return { x: win.snap === 'left' ? 0 : viewport.width - width, y: 0, width, height }
  }
  return { x: win.x, y: win.y, width: win.width, height: win.height }
}

const EDGE = 4

export function tileTarget(point: { clientX: number; clientY: number }, viewport: Viewport): TileTarget | null {
  if (point.clientY < MENU_BAR_HEIGHT) return 'max'
  if (point.clientX <= EDGE) return 'left'
  if (point.clientX >= viewport.width - EDGE) return 'right'
  return null
}

export interface OverviewPlace {
  dx: number
  dy: number
  scale: number
}

const PAD = 48
const FILL = 0.88

export function overviewLayout(windows: WindowState[], viewport: Viewport): Map<AppId, OverviewPlace> {
  const places = new Map<AppId, OverviewPlace>()
  const n = windows.length
  if (n === 0) return places
  const areaWidth = Math.max(1, viewport.width - PAD * 2)
  const areaHeight = Math.max(1, desktopHeight(viewport) - PAD * 2)
  const rects = windows.map((w) => displayRect(w, viewport))

  const scalesFor = (cols: number) => {
    const rows = Math.ceil(n / cols)
    const cellWidth = areaWidth / cols
    const cellHeight = areaHeight / rows
    return rects.map((r) => Math.min(1, (cellWidth * FILL) / r.width, (cellHeight * FILL) / r.height))
  }
  let cols = 1
  for (let c = 2; c <= n; c++) {
    if (Math.min(...scalesFor(c)) > Math.min(...scalesFor(cols))) cols = c
  }
  const rows = Math.ceil(n / cols)
  const cellWidth = areaWidth / cols
  const cellHeight = areaHeight / rows
  const scales = scalesFor(cols)

  windows.forEach((win, i) => {
    const row = Math.floor(i / cols)
    const col = i % cols
    const inRow = row === rows - 1 ? n - row * cols : cols
    const cx = PAD + ((cols - inRow) * cellWidth) / 2 + col * cellWidth + cellWidth / 2
    const cy = PAD + row * cellHeight + cellHeight / 2
    const r = rects[i]
    const scale = scales[i]
    places.set(win.id, {
      scale,
      dx: cx - (r.x + r.width / 2),
      dy: cy - (r.y + r.height - (scale * r.height) / 2),
    })
  })
  return places
}
