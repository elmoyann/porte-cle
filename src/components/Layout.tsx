import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { applyAppearance, loadAppearance } from '../lib/appearance'
import { AppearanceControls } from './AppearanceControls'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/capture', label: 'Capture' },
  { to: '/calendar', label: 'Calendar' },
  { to: '/clusters', label: 'Clusters' },
  { to: '/backup', label: 'Backup' },
]

export function Layout() {
  useEffect(() => {
    applyAppearance(loadAppearance())
  }, [])

  return (
    <div className="shell">
      <div className="atmosphere" aria-hidden="true" />
      <header className="topbar">
        <NavLink to="/" className="brand-mark" end>
          porte-clé
        </NavLink>
        <nav className="nav" aria-label="Primary">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                isActive ? 'nav-link is-active' : 'nav-link'
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <AppearanceControls />
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
