import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { deleteInspiration, listInspirations, saveInspiration, saveOutfit } from '../db'
import { newId, todayISODate } from '../lib/ids'
import { COLORS, SEASONS, VIBES } from '../lib/labels'
import type {
  ColorTag,
  Inspiration,
  InspirationKind,
  Season,
  Vibe,
} from '../types'

export function Capture() {
  const navigate = useNavigate()
  const [wornDate, setWornDate] = useState(todayISODate())
  const [note, setNote] = useState('')
  const [season, setSeason] = useState<Season>('')
  const [vibe, setVibe] = useState<Vibe>('')
  const [colors, setColors] = useState<ColorTag[]>([])
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState('')
  const [outfitId, setOutfitId] = useState(() => newId('outfit'))
  const [inspirations, setInspirations] = useState<Inspiration[]>([])
  const [inspKind, setInspKind] = useState<InspirationKind>('link')
  const [inspTitle, setInspTitle] = useState('')
  const [inspUrl, setInspUrl] = useState('')
  const [inspNote, setInspNote] = useState('')
  const [inspImage, setInspImage] = useState<File | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void listInspirations(outfitId).then(setInspirations)
  }, [outfitId])

  function toggleColor(color: ColorTag) {
    setColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    )
  }

  async function handleSaveOutfit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setStatus(null)
    try {
      const now = new Date().toISOString()
      await saveOutfit({
        id: outfitId,
        wornDate,
        note: note.trim(),
        season,
        vibe,
        colors,
        photoBlob: photoFile ?? undefined,
        photoUrl: photoUrl.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      })
      setStatus('Outfit saved in this browser.')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not save outfit')
    } finally {
      setSaving(false)
    }
  }

  async function handleAddInspiration(e: FormEvent) {
    e.preventDefault()
    // Ensure outfit exists so inspiration has a parent
    const now = new Date().toISOString()
    await saveOutfit({
      id: outfitId,
      wornDate,
      note: note.trim(),
      season,
      vibe,
      colors,
      photoBlob: photoFile ?? undefined,
      photoUrl: photoUrl.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    })

    const item: Inspiration = {
      id: newId('insp'),
      outfitId,
      kind: inspKind,
      title: inspTitle.trim() || inspKind,
      url: inspUrl.trim() || undefined,
      note: inspNote.trim() || undefined,
      imageBlob: inspImage ?? undefined,
      createdAt: now,
    }
    await saveInspiration(item)
    setInspirations((prev) => [...prev, item])
    setInspTitle('')
    setInspUrl('')
    setInspNote('')
    setInspImage(null)
    setStatus('Inspiration linked.')
  }

  async function removeInspiration(id: string) {
    await deleteInspiration(id)
    setInspirations((prev) => prev.filter((i) => i.id !== id))
  }

  function resetForm() {
    setOutfitId(newId('outfit'))
    setWornDate(todayISODate())
    setNote('')
    setSeason('')
    setVibe('')
    setColors([])
    setPhotoFile(null)
    setPhotoUrl('')
    setInspirations([])
    setStatus(null)
  }

  return (
    <section className="page capture-page">
      <header className="page-header">
        <h1>Capture</h1>
        <p>Wear date, a photo, a short note, tags — then link inspiration.</p>
      </header>

      <form className="capture-form" onSubmit={handleSaveOutfit}>
        <label>
          Worn date
          <input
            type="date"
            required
            value={wornDate}
            onChange={(e) => setWornDate(e.target.value)}
          />
        </label>

        <label>
          Note
          <textarea
            rows={3}
            maxLength={280}
            placeholder="Soft coat, loud shoes…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <div className="field-row">
          <label>
            Season
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value as Season)}
            >
              <option value="">—</option>
              {SEASONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Vibe
            <select
              value={vibe}
              onChange={(e) => setVibe(e.target.value as Vibe)}
            >
              <option value="">—</option>
              {VIBES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset>
          <legend>Colors</legend>
          <div className="color-picker">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                className={
                  colors.includes(c.value) ? 'color-chip is-on' : 'color-chip'
                }
                style={{ '--swatch': c.swatch } as CSSProperties}
                onClick={() => toggleColor(c.value)}
                aria-pressed={colors.includes(c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>

        <label>
          Photo upload
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <label>
          Or photo URL
          <input
            type="url"
            placeholder="https://…"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
          />
        </label>

        <div className="cta-row">
          <button className="btn primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save outfit'}
          </button>
          <button className="btn ghost" type="button" onClick={resetForm}>
            New blank
          </button>
          <button
            className="btn ghost"
            type="button"
            onClick={() => navigate('/calendar')}
          >
            Open calendar
          </button>
        </div>
      </form>

      <section className="insp-panel">
        <h2>Inspiration</h2>
        <p className="muted">
          Paste links or upload images — no scraping. Saved with the outfit above.
        </p>

        <form className="insp-form" onSubmit={handleAddInspiration}>
          <label>
            Kind
            <select
              value={inspKind}
              onChange={(e) => setInspKind(e.target.value as InspirationKind)}
            >
              <option value="link">Link / Pinterest</option>
              <option value="image">Image</option>
              <option value="music">Music</option>
              <option value="note">Note</option>
            </select>
          </label>
          <label>
            Title
            <input
              value={inspTitle}
              onChange={(e) => setInspTitle(e.target.value)}
              placeholder="Reference name"
            />
          </label>
          {inspKind !== 'note' && inspKind !== 'image' ? (
            <label>
              URL
              <input
                type="url"
                value={inspUrl}
                onChange={(e) => setInspUrl(e.target.value)}
                placeholder="https://…"
              />
            </label>
          ) : null}
          {inspKind === 'image' ? (
            <label>
              Image file
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setInspImage(e.target.files?.[0] ?? null)}
              />
            </label>
          ) : null}
          <label>
            Note
            <textarea
              rows={2}
              value={inspNote}
              onChange={(e) => setInspNote(e.target.value)}
              placeholder="Why it belongs here"
            />
          </label>
          <button className="btn primary" type="submit">
            Link inspiration
          </button>
        </form>

        {inspirations.length > 0 ? (
          <ul className="insp-list">
            {inspirations.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <span className="muted"> · {item.kind}</span>
                  {item.url ? (
                    <>
                      {' '}
                      <a href={item.url} target="_blank" rel="noreferrer">
                        open
                      </a>
                    </>
                  ) : null}
                  {item.note ? <p>{item.note}</p> : null}
                </div>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => void removeInspiration(item.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {status ? <p className="status-line" role="status">{status}</p> : null}
      <p className="muted">
        Prefer browsing? <Link to="/clusters">Clusters</Link> ·{' '}
        <Link to="/backup">Backup</Link>
      </p>
    </section>
  )
}
