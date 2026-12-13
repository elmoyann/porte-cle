import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { applyAppearance, loadAppearance } from './lib/appearance'
import './index.css'

applyAppearance(loadAppearance())

const ASSET_RE = /assets\/index-[^"' ]+\.js/

function currentAsset(): string | null {
  const script = [...document.scripts].find((item) => ASSET_RE.test(item.src))
  const match = script?.src.match(ASSET_RE)
  return match?.[0] ?? null
}

async function reloadIfStale() {
  const current = currentAsset()
  if (!current) return
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}?fresh=${Date.now()}`, {
      cache: 'no-store',
    })
    if (!res.ok) return
    const html = await res.text()
    const latest = html.match(ASSET_RE)?.[0]
    if (latest && latest !== current) {
      const flag = `porte-cle-reloaded:${latest}`
      if (sessionStorage.getItem(flag)) return
      sessionStorage.setItem(flag, '1')
      location.reload()
    }
  } catch {
    // Offline or blocked fetch should leave the current build in place.
  }
}

void reloadIfStale()
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void reloadIfStale()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
