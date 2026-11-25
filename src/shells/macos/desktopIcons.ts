import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Cell {
  col: number
  row: number
}

export const ICON_WIDTH = 88
const ICON_HEIGHT = 92
export const CELL_WIDTH = 96
export const CELL_HEIGHT = 104
export const MARGIN = 12

interface DesktopIconsState {
  cells: Record<string, Cell>
  place: (cells: Record<string, Cell>) => void
}

export const useDesktopIcons = create<DesktopIconsState>()(
  persist(
    (set) => ({
      cells: {},
      place: (cells) => set((state) => ({ cells: { ...state.cells, ...cells } })),
    }),
    { name: 'pommeos:desktop-icons', version: 1 },
  ),
)

export function gridSize(width: number, height: number) {
  return {
    cols: Math.max(1, Math.floor((width - MARGIN * 2 - ICON_WIDTH) / CELL_WIDTH) + 1),
    rows: Math.max(1, Math.floor((height - MARGIN * 2 - ICON_HEIGHT) / CELL_HEIGHT) + 1),
  }
}

export const cellToPoint = (cell: Cell, width: number) => ({
  x: width - MARGIN - ICON_WIDTH - cell.col * CELL_WIDTH,
  y: MARGIN + cell.row * CELL_HEIGHT,
})

export const pointToCell = (x: number, y: number, width: number, cols: number, rows: number): Cell => ({
  col: Math.min(cols - 1, Math.max(0, Math.round((width - MARGIN - ICON_WIDTH - x) / CELL_WIDTH))),
  row: Math.min(rows - 1, Math.max(0, Math.round((y - MARGIN) / CELL_HEIGHT))),
})

export const cellKey = (cell: Cell) => `${cell.col},${cell.row}`

export function nearestFree(target: Cell, taken: Set<string>, cols: number, rows: number): Cell {
  for (let ring = 0; ring < Math.max(cols, rows); ring++) {
    const candidates: Cell[] = []
    for (let col = target.col - ring; col <= target.col + ring; col++)
      for (let row = target.row - ring; row <= target.row + ring; row++) {
        const onRing = Math.max(Math.abs(col - target.col), Math.abs(row - target.row)) === ring
        if (onRing && col >= 0 && col < cols && row >= 0 && row < rows && !taken.has(cellKey({ col, row })))
          candidates.push({ col, row })
      }
    if (candidates.length) {
      const distance = (c: Cell) => (c.col - target.col) ** 2 + (c.row - target.row) ** 2
      return candidates.sort((a, b) => distance(a) - distance(b))[0]
    }
  }
  return target
}

export function layout(ids: readonly string[], saved: Record<string, Cell>, cols: number, rows: number) {
  const taken = new Set<string>()
  const result = new Map<string, Cell>()
  const claim = (id: string, wanted: Cell) => {
    const cell = nearestFree(
      { col: Math.min(cols - 1, Math.max(0, wanted.col)), row: Math.min(rows - 1, Math.max(0, wanted.row)) },
      taken,
      cols,
      rows,
    )
    taken.add(cellKey(cell))
    result.set(id, cell)
  }
  ids.filter((id) => saved[id]).forEach((id) => claim(id, saved[id]))
  ids.filter((id) => !saved[id]).forEach((id, i) => claim(id, { col: 0, row: i }))
  return { result, taken }
}
