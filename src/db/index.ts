import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Inspiration, Outfit } from '../types'

interface PorteCleDB extends DBSchema {
  outfits: {
    key: string
    value: Outfit
    indexes: { 'by-wornDate': string }
  }
  inspirations: {
    key: string
    value: Inspiration
    indexes: { 'by-outfitId': string }
  }
}

const DB_NAME = 'porte-cle'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<PorteCleDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<PorteCleDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const outfits = db.createObjectStore('outfits', { keyPath: 'id' })
        outfits.createIndex('by-wornDate', 'wornDate')
        const inspirations = db.createObjectStore('inspirations', {
          keyPath: 'id',
        })
        inspirations.createIndex('by-outfitId', 'outfitId')
      },
    })
  }
  return dbPromise
}

export async function listOutfits(): Promise<Outfit[]> {
  const db = await getDb()
  const all = await db.getAll('outfits')
  return all.sort((a, b) => b.wornDate.localeCompare(a.wornDate))
}

export async function getOutfit(id: string): Promise<Outfit | undefined> {
  const db = await getDb()
  return db.get('outfits', id)
}

export async function saveOutfit(outfit: Outfit): Promise<void> {
  const db = await getDb()
  await db.put('outfits', outfit)
}

export async function deleteOutfit(id: string): Promise<void> {
  const db = await getDb()
  const related = await db.getAllFromIndex('inspirations', 'by-outfitId', id)
  const tx = db.transaction(['outfits', 'inspirations'], 'readwrite')
  await tx.objectStore('outfits').delete(id)
  await Promise.all(related.map((item) => tx.objectStore('inspirations').delete(item.id)))
  await tx.done
}

export async function listInspirations(outfitId?: string): Promise<Inspiration[]> {
  const db = await getDb()
  if (outfitId) {
    return db.getAllFromIndex('inspirations', 'by-outfitId', outfitId)
  }
  return db.getAll('inspirations')
}

export async function saveInspiration(item: Inspiration): Promise<void> {
  const db = await getDb()
  await db.put('inspirations', item)
}

export async function deleteInspiration(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('inspirations', id)
}

export async function clearAll(): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['outfits', 'inspirations'], 'readwrite')
  await tx.objectStore('outfits').clear()
  await tx.objectStore('inspirations').clear()
  await tx.done
}

export async function replaceAll(
  outfits: Outfit[],
  inspirations: Inspiration[],
): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['outfits', 'inspirations'], 'readwrite')
  await tx.objectStore('outfits').clear()
  await tx.objectStore('inspirations').clear()
  await Promise.all([
    ...outfits.map((o) => tx.objectStore('outfits').put(o)),
    ...inspirations.map((i) => tx.objectStore('inspirations').put(i)),
  ])
  await tx.done
}
