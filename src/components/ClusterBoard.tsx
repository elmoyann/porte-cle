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
  defaultClusterPositions,
  loadLayout,
  saveLayout,
  scaleFromCentroid,
  type ClusterPositions,
  type Point,
} from '../lib/clusterLayout'
import type { ClusterBy, Outfit } from '../types'

interface Props {
  by: ClusterBy
  groupKey: string
  items: Outfit[]
}

interface DragState {
  id: string
  pointerId: number
  origin: Point
  start: Point
  neighbors: Record<string, Point>
}

export function ClusterBoard({ by, groupKey, items }: Props) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 640, h: 420 })
  const [positions, setPositions] = useState<ClusterPositions>({})
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [hoverShift, setHoverShift] = useState<Point>({ x: 0, y: 0 })
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const positionsRef = useRef(positions)

  const ids = useMemo(() => items.map((o) => o.id), [items])

  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const measure = () => {
      const rect = el.getBoundingClientRect()
      setSize({ w: Math.max(rect.width, 280), h: Math.max(rect.height, 320) })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const saved = loadLayout(by, groupKey)
    const defaults = defaultClusterPositions(ids, size.w, size.h)
    const next: ClusterPositions = {}
    for (const id of ids) {
      next[id] = saved[id]
        ? clampPoint(saved[id], size.w, size.h)
        : defaults[id]
    }
    positionsRef.current = next
    setPositions(next)
  }, [by, groupKey, ids, size.w, size.h])

  const persist = useCallback(
    (next: ClusterPositions) => {
      saveLayout(by, groupKey, next)
    },
    [by, groupKey],
  )

  function onPointerDown(id: string, e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const current = positionsRef.current[id] ?? { x: size.w / 2, y: size.h / 2 }
    const neighbors: Record<string, Point> = {}
    for (const otherId of ids) {
      if (otherId !== id) neighbors[otherId] = { ...(positionsRef.current[otherId] ?? current) }
    }
    dragRef.current = {
      id,
      pointerId: e.pointerId,
      origin: { ...current },
      start: { x: e.clientX, y: e.clientY },
      neighbors,
    }
    setDraggingId(id)
  }

  function onPiecePointerMove(id: string, e: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) {
      if (hoverId === id && !draggingId) {
        const rect = e.currentTarget.getBoundingClientRect()
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 12
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 10
        setHoverShift({ x: nx, y: ny })
      }
      return
    }

    const dx = e.clientX - drag.start.x
    const dy = e.clientY - drag.start.y
    const nextPos = clampPoint(
      { x: drag.origin.x + dx, y: drag.origin.y + dy },
      size.w,
      size.h,
    )

    // Pull neighbors closer or farther based on how far this piece moved
    // from its original neighbors' centroid.
    const neighborEntries = Object.entries(drag.neighbors)
    const next: ClusterPositions = { ...positionsRef.current, [drag.id]: nextPos }

    if (neighborEntries.length > 0) {
      const ncx =
        neighborEntries.reduce((s, [, p]) => s + p.x, 0) / neighborEntries.length
      const ncy =
        neighborEntries.reduce((s, [, p]) => s + p.y, 0) / neighborEntries.length
      const startDist = Math.hypot(drag.origin.x - ncx, drag.origin.y - ncy) || 1
      const nowDist = Math.hypot(nextPos.x - ncx, nextPos.y - ncy)
      const factor = Math.min(1.55, Math.max(0.62, nowDist / startDist))

      for (const [oid, start] of neighborEntries) {
        next[oid] = clampPoint(
          {
            x: ncx + (start.x - ncx) * factor,
            y: ncy + (start.y - ncy) * factor,
          },
          size.w,
          size.h,
        )
      }
    }

    positionsRef.current = next
    setPositions(next)
  }

  function onPiecePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return
    persist(positionsRef.current)
    dragRef.current = null
    setDraggingId(null)
  }

  function spread(factor: number) {
    setPositions((prev) => {
      const next = scaleFromCentroid(prev, factor, size.w, size.h)
      positionsRef.current = next
      persist(next)
      return next
    })
  }

  function resetLayout() {
    const next = defaultClusterPositions(ids, size.w, size.h)
    positionsRef.current = next
    setPositions(next)
    persist(next)
  }

  return (
    <div className="cluster-board-wrap">
      <div className="cluster-board-tools">
        <button type="button" className="btn ghost" onClick={() => spread(0.82)}>
          Pull closer
        </button>
        <button type="button" className="btn ghost" onClick={() => spread(1.22)}>
          Pull farther
        </button>
        <button type="button" className="btn ghost" onClick={resetLayout}>
          Reset
        </button>
      </div>
      <div ref={boardRef} className="cluster-board">
        {items.map((outfit, i) => {
          const pos = positions[outfit.id] ?? { x: size.w / 2, y: size.h / 2 }
          const isHover = hoverId === outfit.id && draggingId !== outfit.id
          const isDrag = draggingId === outfit.id
          const tilt = ((i % 5) - 2) * 1.4
          const hoverX = isHover ? hoverShift.x : 0
          const hoverY = isHover ? hoverShift.y - 4 : 0
          return (
            <div
              key={outfit.id}
              className={
                'cluster-piece' +
                (isDrag ? ' is-dragging' : '') +
                (isHover ? ' is-hover' : '')
              }
              style={{
                transform: `translate(${pos.x + hoverX}px, ${pos.y + hoverY}px) translate(-50%, -50%) rotate(${isHover ? tilt + hoverX * 0.35 : tilt}deg)`,
                zIndex: isDrag ? 8 : isHover ? 6 : 2 + (i % 3),
              }}
              onPointerDown={(e) => onPointerDown(outfit.id, e)}
              onPointerMove={(e) => onPiecePointerMove(outfit.id, e)}
              onPointerUp={onPiecePointerUp}
              onPointerCancel={onPiecePointerUp}
              onPointerEnter={() => setHoverId(outfit.id)}
              onPointerLeave={() => {
                if (hoverId === outfit.id) {
                  setHoverId(null)
                  setHoverShift({ x: 0, y: 0 })
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Move outfit from ${outfit.wornDate}`}
            >
              <OutfitThumb outfit={outfit} compact />
            </div>
          )
        })}
      </div>
    </div>
  )
}
