export interface Point {
  x: number
  y: number
}

export interface ClusterPositions {
  [pieceKey: string]: Point
}

const STORAGE_PREFIX = 'porte-cle-cluster-board-v4:'

export const PIECE_PAD_X = 78
export const PIECE_PAD_Y = 108

export function layoutStorageKey(by: string, groupKey?: string): string {
  return groupKey ? `${STORAGE_PREFIX}${by}:${groupKey}` : `${STORAGE_PREFIX}${by}`
}

export function loadBoardLayout(by: string): ClusterPositions {
  try {
    const raw = localStorage.getItem(layoutStorageKey(by))
    if (!raw) return {}
    const parsed = JSON.parse(raw) as ClusterPositions
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveBoardLayout(by: string, positions: ClusterPositions): void {
  localStorage.setItem(layoutStorageKey(by), JSON.stringify(positions))
}

export function loadLayout(by: string, groupKey: string): ClusterPositions {
  return loadBoardLayout(`${by}:${groupKey}`)
}

export function saveLayout(
  by: string,
  groupKey: string,
  positions: ClusterPositions,
): void {
  saveBoardLayout(`${by}:${groupKey}`, positions)
}

function pieceKey(groupKey: string, outfitId: string): string {
  return `${groupKey}::${outfitId}`
}

export function defaultClusterPositions(
  ids: string[],
  width: number,
  height: number,
): ClusterPositions {
  const positions: ClusterPositions = {}
  const cx = width / 2
  const cy = height / 2
  const n = Math.max(ids.length, 1)
  const radius = Math.min(width * 0.32, height * 0.34, 70 + n * 18)

  ids.forEach((id, i) => {
    if (n === 1) {
      positions[id] = clampPoint({ x: cx, y: cy }, width, height)
      return
    }
    if (n === 2) {
      const gap = Math.min(92, width * 0.16)
      positions[id] = clampPoint(
        { x: cx + (i === 0 ? -gap : gap), y: cy + (i === 0 ? -10 : 12) },
        width,
        height,
      )
      return
    }
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2
    const wobble = ((i * 17) % 11) / 11
    const r = radius * (0.78 + wobble * 0.28)
    positions[id] = clampPoint(
      {
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r * 0.78,
      },
      width,
      height,
    )
  })
  return positions
}

export function defaultGroupedPositions(
  groups: { key: string; ids: string[] }[],
  width: number,
  height: number,
): ClusterPositions {
  const positions: ClusterPositions = {}
  const n = Math.max(groups.length, 1)
  const cols = Math.ceil(Math.sqrt(n))
  const rows = Math.ceil(n / cols)
  const cellW = width / cols
  const cellH = height / rows

  groups.forEach((group, gi) => {
    const col = gi % cols
    const row = Math.floor(gi / cols)
    const cx = (col + 0.5) * cellW
    const cy = (row + 0.5) * cellH
    const localW = Math.max(cellW, 180)
    const localH = Math.max(cellH, 180)
    const local = defaultClusterPositions(group.ids, localW, localH)
    const lcx = localW / 2
    const lcy = localH / 2
    const spread = Math.min(0.85, Math.max(0.42, Math.min(cellW, cellH) / 280))

    group.ids.forEach((id, index) => {
      const p = local[id] ?? { x: lcx, y: lcy }
      const jitterX = (((id.charCodeAt(0) + index * 17) % 9) - 4) * 7
      const jitterY = (((id.charCodeAt(id.length - 1) + index * 11) % 7) - 3) * 8
      positions[pieceKey(group.key, id)] = clampPoint(
        {
          x: cx + (p.x - lcx) * spread * 0.72 + jitterX,
          y: cy + (p.y - lcy) * spread * 0.72 + jitterY,
        },
        width,
        height,
      )
    })
  })
  return positions
}

export function clampPoint(
  p: Point,
  width: number,
  height: number,
  padX = PIECE_PAD_X,
  padY = PIECE_PAD_Y,
): Point {
  const maxX = Math.max(padX, width - padX)
  const maxY = Math.max(padY, height - padY)
  return {
    x: Math.min(maxX, Math.max(padX, p.x)),
    y: Math.min(maxY, Math.max(padY, p.y)),
  }
}

/** Scale every point away from or toward the cluster centroid. */
export function scaleFromCentroid(
  positions: ClusterPositions,
  factor: number,
  width: number,
  height: number,
): ClusterPositions {
  const entries = Object.entries(positions)
  if (entries.length === 0) return positions
  const cx = entries.reduce((s, [, p]) => s + p.x, 0) / entries.length
  const cy = entries.reduce((s, [, p]) => s + p.y, 0) / entries.length
  const next: ClusterPositions = {}
  for (const [id, p] of entries) {
    next[id] = clampPoint(
      {
        x: cx + (p.x - cx) * factor,
        y: cy + (p.y - cy) * factor,
      },
      width,
      height,
    )
  }
  return next
}

/** Pull pieces in each group closer or farther from that group's center. */
export function scaleGroupsFromCentroids(
  positions: ClusterPositions,
  groups: string[][],
  factor: number,
  width: number,
  height: number,
): ClusterPositions {
  const next: ClusterPositions = { ...positions }
  for (const keys of groups) {
    const pts = keys.map((key) => positions[key]).filter(Boolean)
    if (pts.length === 0) continue
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length
    const groupFactor = pts.length === 1 ? 1 : factor
    for (const key of keys) {
      const p = positions[key]
      if (!p) continue
      next[key] = clampPoint(
        {
          x: cx + (p.x - cx) * groupFactor,
          y: cy + (p.y - cy) * groupFactor,
        },
        width,
        height,
      )
    }
  }
  return next
}
