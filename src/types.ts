export type Season = 'spring' | 'summer' | 'fall' | 'winter' | ''
export type Vibe =
  | 'soft'
  | 'sharp'
  | 'playful'
  | 'quiet'
  | 'bold'
  | 'romantic'
  | 'utility'
  | ''

export type ColorTag =
  | 'black'
  | 'white'
  | 'cream'
  | 'gray'
  | 'navy'
  | 'blue'
  | 'green'
  | 'olive'
  | 'brown'
  | 'tan'
  | 'red'
  | 'pink'
  | 'orange'
  | 'yellow'
  | 'purple'
  | 'metallic'

export type InspirationKind = 'link' | 'image' | 'music' | 'note'

export interface Inspiration {
  id: string
  outfitId: string
  kind: InspirationKind
  title: string
  url?: string
  imageBlob?: Blob
  imageUrl?: string
  note?: string
  createdAt: string
}

export interface Outfit {
  id: string
  wornDate: string // YYYY-MM-DD
  note: string
  season: Season
  vibe: Vibe
  colors: ColorTag[]
  photoBlob?: Blob
  photoUrl?: string
  createdAt: string
  updatedAt: string
}

export interface BackupPayload {
  version: 1
  exportedAt: string
  outfits: Array<Omit<Outfit, 'photoBlob'> & { photoDataUrl?: string }>
  inspirations: Array<
    Omit<Inspiration, 'imageBlob'> & { imageDataUrl?: string }
  >
  appearance?: {
    background: string
    fontColor: string
    font: string
  }
}

export type ClusterBy = 'color' | 'season' | 'vibe'
