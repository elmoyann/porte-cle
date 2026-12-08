import { Link } from 'react-router-dom'
import { OutfitThumb } from '../components/OutfitThumb'
import { useOutfits } from '../hooks/useOutfits'

function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

export function Calendar() {
  const { outfits, loading, error } = useOutfits()

  const byMonth = outfits.reduce<Record<string, typeof outfits>>((acc, o) => {
    const key = monthKey(o.wornDate)
    ;(acc[key] ??= []).push(o)
    return acc
  }, {})

  const months = Object.keys(byMonth).sort((a, b) => b.localeCompare(a))

  return (
    <section className="page calendar-page">
      <header className="page-header">
        <h1>Calendar</h1>
        <p>A calm timeline of days you dressed with intention.</p>
      </header>

      {loading ? <p className="muted">Loading…</p> : null}
      {error ? <p className="error">{error}</p> : null}

      {!loading && outfits.length === 0 ? (
        <div className="empty-state">
          <p>No outfits yet. Capture one to start the timeline.</p>
          <Link className="btn primary" to="/capture">
            Capture
          </Link>
        </div>
      ) : null}

      <div className="timeline">
        {months.map((month) => (
          <section key={month} className="month-block">
            <h2>{monthLabel(month)}</h2>
            <ul className="timeline-list">
              {byMonth[month].map((outfit) => (
                <li key={outfit.id}>
                  <OutfitThumb outfit={outfit} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}
