import { useState, type ChangeEvent } from 'react'
import { useOutfits } from '../hooks/useOutfits'
import {
  downloadBackupJson,
  exportBackup,
  importBackup,
} from '../lib/backup'
import type { BackupPayload } from '../types'

export function Backup() {
  const { refresh } = useOutfits()
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleExport() {
    setBusy(true)
    setMessage(null)
    try {
      const payload = await exportBackup()
      downloadBackupJson(payload)
      setMessage(
        `Exported ${payload.outfits.length} outfits and ${payload.inspirations.length} inspirations.`,
      )
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setMessage(null)
    try {
      const text = await file.text()
      const payload = JSON.parse(text) as BackupPayload
      await importBackup(payload)
      await refresh()
      setMessage(
        `Imported ${payload.outfits.length} outfits and ${payload.inspirations.length} inspirations.`,
      )
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  return (
    <section className="page backup-page">
      <header className="page-header">
        <h1>Backup</h1>
        <p>
          Everything lives in IndexedDB in this browser. Export JSON to keep a
          copy or move devices.
        </p>
      </header>

      <div className="cta-row">
        <button
          className="btn primary"
          type="button"
          disabled={busy}
          onClick={() => void handleExport()}
        >
          Export JSON
        </button>
        <label className="btn ghost file-btn">
          Import JSON
          <input
            type="file"
            accept="application/json,.json"
            hidden
            disabled={busy}
            onChange={(ev) => void handleImport(ev)}
          />
        </label>
      </div>

      {message ? <p className="status-line" role="status">{message}</p> : null}
    </section>
  )
}
