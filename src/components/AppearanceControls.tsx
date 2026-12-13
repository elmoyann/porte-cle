import { useEffect, useState } from 'react'
import {
  applyAppearance,
  DEFAULT_APPEARANCE,
  FONT_OPTIONS,
  loadAppearance,
  saveAppearance,
  type Appearance,
  type FontChoice,
} from '../lib/appearance'

export function AppearanceControls() {
  const [appearance, setAppearance] = useState<Appearance>(() => loadAppearance())
  const [open, setOpen] = useState(false)

  useEffect(() => {
    applyAppearance(appearance)
  }, [appearance])

  useEffect(() => {
    const sync = () => {
      const next = loadAppearance()
      setAppearance((prev) =>
        prev.background === next.background &&
        prev.fontColor === next.fontColor &&
        prev.font === next.font
          ? prev
          : next,
      )
    }
    window.addEventListener('porte-cle-appearance', sync)
    return () => window.removeEventListener('porte-cle-appearance', sync)
  }, [])

  function update(patch: Partial<Appearance>) {
    setAppearance((prev) => {
      const next = { ...prev, ...patch }
      saveAppearance(next)
      applyAppearance(next)
      return next
    })
  }

  return (
    <div className="appearance">
      <button
        type="button"
        className="btn ghost appearance-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Appearance
      </button>
      {open ? (
        <div className="appearance-panel" role="group" aria-label="Appearance">
          <label>
            Background
            <input
              type="color"
              aria-label="Background color"
              value={appearance.background}
              onChange={(e) => update({ background: e.target.value })}
            />
          </label>
          <label>
            Font color
            <input
              type="color"
              aria-label="Font color"
              value={appearance.fontColor}
              onChange={(e) => update({ fontColor: e.target.value })}
            />
          </label>
          <label>
            Font
            <select
              aria-label="Font choice"
              value={appearance.font}
              onChange={(e) => update({ font: e.target.value as FontChoice })}
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              saveAppearance(DEFAULT_APPEARANCE)
              applyAppearance(DEFAULT_APPEARANCE)
              setAppearance({ ...DEFAULT_APPEARANCE })
            }}
          >
            Reset look
          </button>
        </div>
      ) : null}
    </div>
  )
}
