import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClusterBoard } from '../components/ClusterBoard'
import { useOutfits } from '../hooks/useOutfits'
import { CLUSTER_OPTIONS, COLORS, SEASONS, VIBES } from '../lib/labels'
import type { ClusterBy, Outfit } from '../types'

function clusterLabel(by: ClusterBy, key: string): string {
  if (by === 'color') {
    return COLORS.find((c) => c.value === key)?.label ?? key
  }
  if (by === 'season') {
    return SEASONS.find((s) => s.value === key)?.label ?? key
  }
  return VIBES.find((v) => v.value === key)?.label ?? key
}

function groupOutfits(outfits: Outfit[], by: ClusterBy): [string, Outfit[]][] {
  const map = new Map<string, Outfit[]>()

  for (const outfit of outfits) {
    const keys =
      by === 'color'
        ? outfit.colors.length
          ? outfit.colors
          : (['untagged'] as const)
        : by === 'season'
          ? [outfit.season || 'untagged']
          : [outfit.vibe || 'untagged']

    for (const key of keys) {
      const list = map.get(key) ?? []
      list.push(outfit)
      map.set(key, list)
    }
  }

  return [...map.entries()].sort((a, b) => {
    if (a[0] === 'untagged') return 1
    if (b[0] === 'untagged') return -1
    return clusterLabel(by, a[0]).localeCompare(clusterLabel(by, b[0]))
  })
}

export function Clusters() {
  const { outfits, loading, error } = useOutfits()
  const [by, setBy] = useState<ClusterBy>('color')
  const groups = useMemo(() => groupOutfits(outfits, by), [outfits, by])
  const boardGroups = useMemo(
    () =>
      groups.map(([key, items]) => ({
        key,
        label: key === 'untagged' ? 'Untagged' : clusterLabel(by, key),
        items,
      })),
    [groups, by],
  )

  return (
    <section className="page clusters-page" data-clusters-ui="board">
      <header className="page-header">
        <h1>Clusters</h1>
        <p>
          A draggable moodboard. Pieces stay grouped by color, season, or vibe.
          Drag a piece, pull a group closer or farther, and hover to nudge it.
        </p>
        <div className="segmented" role="tablist" aria-label="Group by">
          {CLUSTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={by === opt.value}
              className={by === opt.value ? 'is-active' : undefined}
              onClick={() => setBy(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      {loading ? <p className="muted">Loading…</p> : null}
      {error ? <p className="error">{error}</p> : null}

      {!loading && outfits.length === 0 ? (
        <div className="empty-state">
          <p>Clusters fill once outfits have colors, seasons, or vibes.</p>
          <Link className="btn primary" to="/capture">
            Capture
          </Link>
        </div>
      ) : null}

      {!loading ? <ClusterBoard by={by} groups={boardGroups} /> : null}
    </section>
  )
}
