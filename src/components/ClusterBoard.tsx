import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { OutfitThumb } from './OutfitThumb'
import {
  clampPoint,
  defaultGroupedPositions,
  loadBoardLayout,
  saveBoardLayout,
  scaleGroupsFromCentroids,
  type ClusterPositions,
  type Point,
} from '../lib/clusterLayout'
import type { ClusterBy, Outfit } from '../types'

export interface BoardGroup {
  key: string
  label: string
  items: Outfit[]
}

interface Props {
  by: ClusterBy
  groups: BoardGroup[]
}

interface DragState {
  pieceKey: string
  groupKey: string
  pointerId: number
  origin: Point
  start: Point
  neighbors: Record<string, Point>
}

function pieceKey(groupKey: string, outfitId: string): string {
  return `${groupKey}::${outfitId}`
}

function hashKey(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return hash
}

function pieceSize(key: string): number {
  const sizes = [96, 118, 142, 164]
  return sizes[hashKey(key) % sizes.length]
}

function pieceTilt(key: string): number {
  return ((hashKey(key) % 13) - 6) * 1.15
}

export function ClusterBoard({ by, groups }: Props) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 720, h: 520 })
  const [positions, setPositions] = useState<ClusterPositions>({})
  const [hoverKey, setHoverKey] = useState<string | null>(null)
  const [hoverShift, setHoverShift] = useState<Point>({ x: 0, y: -8 })
  const [draggingKey, setDraggingKey] = useState<string | null>(null)
  const [showLines, setShowLines] = useState(() => localStorage.getItem('porte-cle-cluster-lines') !== 'off')
  const dragRef = useRef<DragState | null>(null)
  const positionsRef = useRef(positions)
  const sizeRef = useRef(size)
  const groupsRef = useRef(groups)

  sizeRef.current = size
  groupsRef.current = groups

  const pieces = useMemo(
    () =>
      groups.flatMap((group) =>
        group.items.map((outfit) => ({
          key: pieceKey(group.key, outfit.id),
          groupKey: group.key,
          outfit,
        })),
      ),
    [groups],
  )

  const membership = useMemo(
    () => groups.map((group) => `${group.key}:${group.items.map((item) => item.id).join(',')}`).join('|'),
    [groups],
  )

  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const measure = () => {
      const rect = el.getBoundingClientRect()
      const next = { w: Math.max(rect.width, 280), h: Math.max(rect.height, 360) }
      setSize((prev) => (prev.w === next.w && prev.h === next.h ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const saved = loadBoardLayout(by)
    const defaults = defaultGroupedPositions(
      groups.map((group) => ({
        key: group.key,
        ids: group.items.map((item) => item.id),
      })),
      size.w,
      size.h,
    )
    const next: ClusterPositions = {}
    for (const piece of pieces) {
      next[piece.key] = saved[piece.key]
        ? clampPoint(saved[piece.key], size.w, size.h)
        : defaults[piece.key] ?? clampPoint({ x: size.w / 2, y: size.h / 2 }, size.w, size.h)
    }
    positionsRef.current = next
    setPositions(next)
    // membership captures group identity; size reclamps existing saved points
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [by, membership, size.w, size.h])

  const persist = useCallback(
    (next: ClusterPositions) => {
      saveBoardLayout(by, next)
    },
    [by],
  )

  const applyDrag = useCallback((clientX: number, clientY: number, pointerId: number) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== pointerId) return
    const { w, h } = sizeRef.current
    const dx = clientX - drag.start.x
    const dy = clientY - drag.start.y
    const nextPos = clampPoint({ x: drag.origin.x + dx, y: drag.origin.y + dy }, w, h)
    const neighborEntries = Object.entries(drag.neighbors)
    const next: ClusterPositions = { ...positionsRef.current, [drag.pieceKey]: nextPos }

    if (neighborEntries.length > 0) {
      // Include the dragged piece so a two-piece group still has a center
      // that is not the neighbor itself. Scaling around the neighbor alone
      // leaves that neighbor in place.
      const starts = [drag.origin, ...neighborEntries.map(([, p]) => p)]
      const cx = starts.reduce((s, p) => s + p.x, 0) / starts.length
      const cy = starts.reduce((s, p) => s + p.y, 0) / starts.length
      const startDist = Math.hypot(drag.origin.x - cx, drag.origin.y - cy)
      const nowDist = Math.hypot(nextPos.x - cx, nextPos.y - cy)
      const factor =
        startDist < 8 ? 1 : Math.min(1.7, Math.max(0.55, nowDist / startDist))
      for (const [oid, start] of neighborEntries) {
        next[oid] = clampPoint(
          {
            x: cx + (start.x - cx) * factor,
            y: cy + (start.y - cy) * factor,
          },
          w,
          h,
        )
      }
    }

    positionsRef.current = next
    setPositions(next)
  }, [])

  useEffect(() => {
    function onMove(e: PointerEvent) {
      if (!dragRef.current) return
      applyDrag(e.clientX, e.clientY, e.pointerId)
    }
    function onUp(e: PointerEvent) {
      if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return
      persist(positionsRef.current)
      dragRef.current = null
      setDraggingKey(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [applyDrag, persist])

  function onPointerDown(pieceKeyValue: string, groupKey: string, e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const current = positionsRef.current[pieceKeyValue] ?? { x: size.w / 2, y: size.h / 2 }
    const neighbors: Record<string, Point> = {}
    for (const piece of pieces) {
      if (piece.groupKey === groupKey && piece.key !== pieceKeyValue) {
        neighbors[piece.key] = { ...(positionsRef.current[piece.key] ?? current) }
      }
    }
    dragRef.current = {
      pieceKey: pieceKeyValue,
      groupKey,
      pointerId: e.pointerId,
      origin: { ...current },
      start: { x: e.clientX, y: e.clientY },
      neighbors,
    }
    setDraggingKey(pieceKeyValue)
    setHoverKey(null)
  }

  function spread(factor: number) {
    const grouped = groupsRef.current.map((group) =>
      group.items.map((item) => pieceKey(group.key, item.id)),
    )
    setPositions((prev) => {
      const next = scaleGroupsFromCentroids(prev, grouped, factor, sizeRef.current.w, sizeRef.current.h)
      positionsRef.current = next
      persist(next)
      return next
    })
  }

  function resetLayout() {
    const next = defaultGroupedPositions(
      groups.map((group) => ({
        key: group.key,
        ids: group.items.map((item) => item.id),
      })),
      size.w,
      size.h,
    )
    positionsRef.current = next
    setPositions(next)
    persist(next)
  }

  const labels = groups.map((group) => {
    const keys = group.items.map((item) => pieceKey(group.key, item.id))
    const pts = keys.map((key) => positions[key]).filter(Boolean)
    if (pts.length === 0) return null
    const x = pts.reduce((s, p) => s + p.x, 0) / pts.length
    const y = pts.reduce((s, p) => s + p.y, 0) / pts.length
    return { key: group.key, label: group.label, count: group.items.length, x, y }
  })

  return (
    <div className="cluster-board-wrap" data-clusters-ui="board">
      <div className="cluster-board-tools">
        <button type="button" className="btn ghost" onClick={() => spread(0.78)}>
          Pull closer
        </button>
        <button type="button" className="btn ghost" onClick={() => spread(1.28)}>
          Pull farther
        </button>
        <button type="button" className="btn ghost" onClick={resetLayout}>
          Reset
        </button>
        <button
          type="button"
          className="btn ghost"
          aria-pressed={showLines}
          onClick={() => {
            setShowLines((value) => {
              const next = !value
              localStorage.setItem('porte-cle-cluster-lines', next ? 'on' : 'off')
              return next
            })
          }}
        >
          {showLines ? 'Hide lines' : 'Show lines'}
        </button>
      </div>
      <div ref={boardRef} className="cluster-board" data-testid="cluster-board">
        {pieces.length === 0 ? (
          <p className="cluster-board-empty">The moodboard is ready. Saved outfits land here as draggable pieces.</p>
        ) : null}
        {showLines ? (
          <svg className="cluster-lines" aria-hidden="true">
            {groups.flatMap((group) => {
              const keys = group.items.map((item) => pieceKey(group.key, item.id))
              return keys.slice(1).map((key, index) => {
                const from = positions[keys[index]]
                const to = positions[key]
                if (!from || !to) return null
                return (
                  <line
                    key={`${keys[index]}-${key}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                  />
                )
              })
            })}
          </svg>
        ) : null}
        {labels.map((label) =>
          label ? (
            <div
              key={`label-${label.key}`}
              className="cluster-group-label"
              style={{ transform: `translate(${label.x}px, ${label.y}px) translate(-50%, -50%)` }}
            >
              {label.label}
              <span>{label.count}</span>
            </div>
          ) : null,
        )}
        {pieces.map((piece, i) => {
          const pos = positions[piece.key] ?? { x: size.w / 2, y: size.h / 2 }
          const isHover = hoverKey === piece.key && draggingKey !== piece.key
          const isDrag = draggingKey === piece.key
          const tilt = pieceTilt(piece.key)
          const hoverX = isHover ? hoverShift.x : 0
          const hoverY = isHover ? hoverShift.y : 0
          const width = pieceSize(piece.key)
          return (
            <div
              key={piece.key}
              className={
                'cluster-piece' +
                (isDrag ? ' is-dragging' : '') +
                (isHover ? ' is-hover' : '')
              }
              data-piece={piece.key}
              data-size={width}
              style={{
                width,
                transform: `translate(${pos.x + hoverX}px, ${pos.y + hoverY}px) translate(-50%, -50%) rotate(${isHover ? tilt + hoverX * 0.4 : tilt}deg) scale(${isHover ? 1.04 : 1})`,
                zIndex: isDrag ? 8 : isHover ? 6 : 2 + (i % 3),
              }}
              onPointerDown={(e) => onPointerDown(piece.key, piece.groupKey, e)}
              onPointerEnter={() => {
                if (draggingKey) return
                setHoverKey(piece.key)
                setHoverShift({ x: 0, y: -10 })
              }}
              onPointerMove={(e) => {
                if (dragRef.current || hoverKey !== piece.key) return
                const rect = e.currentTarget.getBoundingClientRect()
                const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 16
                const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 12 - 8
                setHoverShift({ x: nx, y: ny })
              }}
              onPointerLeave={() => {
                if (hoverKey === piece.key) {
                  setHoverKey(null)
                  setHoverShift({ x: 0, y: -8 })
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Move outfit from ${piece.outfit.wornDate}`}
            >
              <OutfitThumb outfit={piece.outfit} compact />
            </div>
          )
        })}
      </div>
    </div>
  )
}
