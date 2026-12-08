import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { OutfitThumb } from '../components/OutfitThumb'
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

  return (
    <section className="page clusters-page">
      <header className="page-header">
        <h1>Clusters</h1>
        <p>Same journal, sorted into a soft moodboard.</p>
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

      <div className="moodboard">
        {groups.map(([key, items]) => (
          <section key={key} className="cluster-group">
            <h2>
              {key === 'untagged' ? 'Untagged' : clusterLabel(by, key)}
              <span className="count">{items.length}</span>
            </h2>
            <ul className="cluster-grid">
              {items.map((outfit) => (
                <li key={`${key}-${outfit.id}`}>
                  <OutfitThumb outfit={outfit} compact />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}
