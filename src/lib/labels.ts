import type { ClusterBy, ColorTag, Season, Vibe } from '../types'

export const SEASONS: { value: Season; label: string }[] = [
  { value: 'spring', label: 'Spring' },
  { value: 'summer', label: 'Summer' },
  { value: 'fall', label: 'Fall' },
  { value: 'winter', label: 'Winter' },
]

export const VIBES: { value: Vibe; label: string }[] = [
  { value: 'soft', label: 'Soft' },
  { value: 'sharp', label: 'Sharp' },
  { value: 'playful', label: 'Playful' },
  { value: 'quiet', label: 'Quiet' },
  { value: 'bold', label: 'Bold' },
  { value: 'romantic', label: 'Romantic' },
  { value: 'utility', label: 'Utility' },
]

export const COLORS: { value: ColorTag; label: string; swatch: string }[] = [
  { value: 'black', label: 'Black', swatch: '#1a1a1a' },
  { value: 'white', label: 'White', swatch: '#f5f5f2' },
  { value: 'cream', label: 'Cream', swatch: '#e8dfd0' },
  { value: 'gray', label: 'Gray', swatch: '#8a8a86' },
  { value: 'navy', label: 'Navy', swatch: '#1e2a44' },
  { value: 'blue', label: 'Blue', swatch: '#3d6ea5' },
  { value: 'green', label: 'Green', swatch: '#3f6b4e' },
  { value: 'olive', label: 'Olive', swatch: '#6b6b3f' },
  { value: 'brown', label: 'Brown', swatch: '#5c3d2e' },
  { value: 'tan', label: 'Tan', swatch: '#c4a882' },
  { value: 'red', label: 'Red', swatch: '#9c2f2f' },
  { value: 'pink', label: 'Pink', swatch: '#d4a0a8' },
  { value: 'orange', label: 'Orange', swatch: '#c46a2f' },
  { value: 'yellow', label: 'Yellow', swatch: '#d4b84a' },
  { value: 'purple', label: 'Purple', swatch: '#5c4a6e' },
  { value: 'metallic', label: 'Metallic', swatch: '#a8a8b0' },
]

export const CLUSTER_OPTIONS: { value: ClusterBy; label: string }[] = [
  { value: 'color', label: 'Color' },
  { value: 'season', label: 'Season' },
  { value: 'vibe', label: 'Vibe' },
]

export function formatWornDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function colorSwatch(value: ColorTag): string {
  return COLORS.find((c) => c.value === value)?.swatch ?? '#888'
}
