export interface Point {
  x: number
  y: number
}

export interface ClusterPositions {
  [outfitId: string]: Point
}

const STORAGE_PREFIX = 'porte-cle-cluster-layout-v2:'

export const PIECE_PAD_X = 78
export const PIECE_PAD_Y = 108

export function layoutStorageKey(by: string, groupKey: string): string {
  return `${STORAGE_PREFIX}${by}:${groupKey}`
}

export function loadLayout(by: string, groupKey: string): ClusterPositions {
  try {
    const raw = localStorage.getItem(layoutStorageKey(by, groupKey))
    if (!raw) return {}
    const parsed = JSON.parse(raw) as ClusterPositions
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveLayout(
  by: string,
  groupKey: string,
  positions: ClusterPositions,
): void {
  localStorage.setItem(layoutStorageKey(by, groupKey), JSON.stringify(positions))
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
