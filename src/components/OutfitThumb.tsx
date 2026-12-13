import { useObjectUrl } from '../hooks/useObjectUrl'
import { colorSwatch, formatWornDate } from '../lib/labels'
import type { Outfit } from '../types'

interface Props {
  outfit: Outfit
  compact?: boolean
}

export function OutfitThumb({ outfit, compact }: Props) {
  const blobUrl = useObjectUrl(outfit.photoBlob)
  const src = blobUrl || outfit.photoUrl

  return (
    <article className={compact ? 'outfit-thumb compact' : 'outfit-thumb'}>
      <div className="outfit-thumb-media">
        {src ? (
          <img src={src} alt="" loading="lazy" draggable={false} />
        ) : (
          <div className="outfit-thumb-empty" aria-hidden="true">
            <span>no photo</span>
          </div>
        )}
      </div>
      <div className="outfit-thumb-meta">
        <time dateTime={outfit.wornDate}>{formatWornDate(outfit.wornDate)}</time>
        {outfit.note ? <p>{outfit.note}</p> : null}
        {outfit.colors.length > 0 ? (
          <ul className="swatch-row" aria-label="Colors">
            {outfit.colors.map((c) => (
              <li
                key={c}
                style={{ background: colorSwatch(c) }}
                title={c}
              />
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  )
}
