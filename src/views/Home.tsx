import { Link } from 'react-router-dom'
import { useOutfits } from '../hooks/useOutfits'

export function Home() {
  const { outfits, loading } = useOutfits()
  const count = outfits.length

  return (
    <section className="home hero-surface">
      <div className="home-copy">
        <h1 className="brand-hero">porte-clé</h1>
        <p className="lede">
          A quiet place for what you wore and what inspired it.
        </p>
        <div className="cta-row">
          <Link className="btn primary" to="/capture">
            Add an outfit
          </Link>
          <Link className="btn ghost" to="/calendar">
            Browse calendar
          </Link>
          <Link className="btn ghost" to="/clusters">
            See clusters
          </Link>
        </div>
        <p className="home-status" aria-live="polite">
          {loading
            ? 'Opening your journal…'
            : count === 0
              ? 'Blank slate — nothing saved yet.'
              : `${count} outfit${count === 1 ? '' : 's'} in this browser.`}
        </p>
      </div>
      <div className="home-wall" aria-hidden="true">
        <div className="wall-panel wall-a" />
        <div className="wall-panel wall-b" />
        <div className="wall-panel wall-c" />
      </div>
    </section>
  )
}
