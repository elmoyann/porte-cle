export type FontChoice = 'studio' | 'baskerville' | 'newsreader' | 'source-sans'

export interface Appearance {
  background: string
  fontColor: string
  font: FontChoice
}

export const APPEARANCE_KEY = 'porte-cle-appearance-v1'

export const DEFAULT_APPEARANCE: Appearance = {
  background: '#e6ebe4',
  fontColor: '#1c2420',
  font: 'studio',
}

export const FONT_OPTIONS: { value: FontChoice; label: string; display: string; body: string }[] = [
  {
    value: 'studio',
    label: 'Studio',
    display: "'Fraunces', Georgia, serif",
    body: "'Figtree', 'Segoe UI', sans-serif",
  },
  {
    value: 'baskerville',
    label: 'Baskerville',
    display: "'Libre Baskerville', Georgia, serif",
    body: "'Libre Baskerville', Georgia, serif",
  },
  {
    value: 'newsreader',
    label: 'Newsreader',
    display: "'Newsreader', Georgia, serif",
    body: "'Newsreader', Georgia, serif",
  },
  {
    value: 'source-sans',
    label: 'Source Sans',
    display: "'Source Sans 3', 'Segoe UI', sans-serif",
    body: "'Source Sans 3', 'Segoe UI', sans-serif",
  },
]

const HEX = /^#([0-9a-fA-F]{6})$/

export function isFontChoice(value: unknown): value is FontChoice {
  return FONT_OPTIONS.some((opt) => opt.value === value)
}

export function normalizeAppearance(value: unknown): Appearance {
  const raw = value && typeof value === 'object' ? (value as Partial<Appearance>) : {}
  return {
    background: typeof raw.background === 'string' && HEX.test(raw.background)
      ? raw.background
      : DEFAULT_APPEARANCE.background,
    fontColor: typeof raw.fontColor === 'string' && HEX.test(raw.fontColor)
      ? raw.fontColor
      : DEFAULT_APPEARANCE.fontColor,
    font: isFontChoice(raw.font) ? raw.font : DEFAULT_APPEARANCE.font,
  }
}

export function loadAppearance(): Appearance {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY)
    if (!raw) return { ...DEFAULT_APPEARANCE }
    return normalizeAppearance(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_APPEARANCE }
  }
}

export function saveAppearance(appearance: Appearance): void {
  localStorage.setItem(APPEARANCE_KEY, JSON.stringify(normalizeAppearance(appearance)))
}

export function applyAppearance(appearance: Appearance): void {
  const next = normalizeAppearance(appearance)
  const root = document.documentElement
  const font = FONT_OPTIONS.find((opt) => opt.value === next.font) ?? FONT_OPTIONS[0]
  root.style.setProperty('--paper', next.background)
  root.style.setProperty('--ink', next.fontColor)
  root.style.setProperty('--ink-soft', `color-mix(in srgb, ${next.fontColor} 78%, ${next.background})`)
  root.style.setProperty('--mute', `color-mix(in srgb, ${next.fontColor} 55%, ${next.background})`)
  root.style.setProperty('--mist', `color-mix(in srgb, ${next.background} 72%, white)`)
  root.style.setProperty('--paper-deep', `color-mix(in srgb, ${next.background} 84%, ${next.fontColor})`)
  root.style.setProperty('--font-display', font.display)
  root.style.setProperty('--font-body', font.body)
  root.style.background = next.background
  root.style.color = next.fontColor
  document.body.style.background = next.background
  document.body.style.color = next.fontColor
}
