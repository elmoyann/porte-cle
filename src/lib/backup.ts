import { listInspirations, listOutfits, replaceAll } from '../db'
import type { BackupPayload, Inspiration, Outfit } from '../types'
import { applyAppearance, loadAppearance, normalizeAppearance, saveAppearance } from './appearance'

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return res.blob()
}

export async function exportBackup(): Promise<BackupPayload> {
  const outfits = await listOutfits()
  const inspirations = await listInspirations()

  const outfitsOut: BackupPayload['outfits'] = await Promise.all(
    outfits.map(async ({ photoBlob, ...rest }) => {
      const photoDataUrl = photoBlob ? await blobToDataUrl(photoBlob) : undefined
      return { ...rest, photoDataUrl }
    }),
  )

  const inspirationsOut: BackupPayload['inspirations'] = await Promise.all(
    inspirations.map(async ({ imageBlob, ...rest }) => {
      const imageDataUrl = imageBlob ? await blobToDataUrl(imageBlob) : undefined
      return { ...rest, imageDataUrl }
    }),
  )

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    outfits: outfitsOut,
    inspirations: inspirationsOut,
    appearance: loadAppearance(),
  }
}

export async function importBackup(payload: BackupPayload): Promise<void> {
  if (payload.version !== 1) {
    throw new Error('Unsupported backup version')
  }

  const outfits: Outfit[] = await Promise.all(
    payload.outfits.map(async ({ photoDataUrl, ...rest }) => {
      const photoBlob = photoDataUrl ? await dataUrlToBlob(photoDataUrl) : undefined
      return { ...rest, photoBlob }
    }),
  )

  const inspirations: Inspiration[] = await Promise.all(
    payload.inspirations.map(async ({ imageDataUrl, ...rest }) => {
      const imageBlob = imageDataUrl ? await dataUrlToBlob(imageDataUrl) : undefined
      return { ...rest, imageBlob }
    }),
  )

  await replaceAll(outfits, inspirations)

  if (payload.appearance) {
    const appearance = normalizeAppearance(payload.appearance)
    saveAppearance(appearance)
    applyAppearance(appearance)
    window.dispatchEvent(new Event('porte-cle-appearance'))
  }
}

export function downloadBackupJson(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `porte-cle-backup-${payload.exportedAt.slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
