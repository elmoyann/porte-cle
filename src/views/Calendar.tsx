import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { useOutfits } from '../hooks/useOutfits'
import { colorSwatch } from '../lib/labels'
import type { Outfit } from '../types'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function toISO(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`
}

function todayParts() {
  const now = new Date()
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() }
}

interface Cell {
  iso: string
  day: number
  inMonth: boolean
}

function monthCells(year: number, month: number): Cell[] {
  const first = new Date(year, month, 1)
  const startPad = first.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prevDays = new Date(year, month, 0).getDate()
  const cells: Cell[] = []

  for (let i = startPad - 1; i >= 0; i--) {
    const day = prevDays - i
    const date = new Date(year, month - 1, day)
    cells.push({
      iso: toISO(date.getFullYear(), date.getMonth(), day),
      day,
      inMonth: false,
    })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ iso: toISO(year, month, day), day, inMonth: true })
  }

  let nextDay = 1
  while (cells.length % 7 !== 0 || cells.length < 35) {
    const date = new Date(year, month + 1, nextDay)
    cells.push({
      iso: toISO(date.getFullYear(), date.getMonth(), nextDay),
      day: nextDay,
      inMonth: false,
    })
    nextDay += 1
    if (cells.length >= 42) break
  }

  return cells
}

function DayOutfit({ outfit }: { outfit: Outfit }) {
  const blobUrl = useObjectUrl(outfit.photoBlob)
  const src = blobUrl || outfit.photoUrl
  const label = outfit.note?.trim() || outfit.vibe || outfit.season || 'Outfit'
  const accent = outfit.colors[0] ? colorSwatch(outfit.colors[0]) : 'var(--celadon)'

  return (
    <div className="cal-event" title={label}>
      {src ? (
        <img src={src} alt="" />
      ) : (
        <span className="cal-event-dot" style={{ background: accent }} />
      )}
      <span className="cal-event-label">{label}</span>
    </div>
  )
}

export function Calendar() {
  const { outfits, loading, error } = useOutfits()
  const today = todayParts()
  const [cursor, setCursor] = useState({ y: today.y, m: today.m })

  const byDate = useMemo(() => {
    const map = new Map<string, Outfit[]>()
    for (const outfit of outfits) {
      const list = map.get(outfit.wornDate) ?? []
      list.push(outfit)
      map.set(outfit.wornDate, list)
    }
    return map
  }, [outfits])

  const cells = useMemo(() => monthCells(cursor.y, cursor.m), [cursor])
  const monthTitle = new Date(cursor.y, cursor.m, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const todayISO = toISO(today.y, today.m, today.d)

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const next = new Date(c.y, c.m + delta, 1)
      return { y: next.getFullYear(), m: next.getMonth() }
    })
  }

  return (
    <section className="page calendar-page">
      <header className="page-header">
        <h1>Calendar</h1>
        <p>A month of days, with what you wore under each date.</p>
      </header>

      {loading ? <p className="muted">Loading…</p> : null}
      {error ? <p className="error">{error}</p> : null}

      {!loading && outfits.length === 0 ? (
        <div className="empty-state">
          <p>No outfits yet. Capture one and it will land on its worn day.</p>
          <Link className="btn primary" to="/capture">
            Capture
          </Link>
        </div>
      ) : null}

      <div className="month-cal">
        <div className="month-cal-toolbar">
          <h2>{monthTitle}</h2>
          <div className="month-cal-nav">
            <button type="button" className="cal-nav-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              ‹
            </button>
            <button
              type="button"
              className="cal-nav-btn today"
              onClick={() => setCursor({ y: today.y, m: today.m })}
            >
              Today
            </button>
            <button type="button" className="cal-nav-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
              ›
            </button>
          </div>
        </div>

        <div className="month-cal-weekdays" role="row">
          {WEEKDAYS.map((d) => (
            <div key={d} className="month-cal-weekday">
              {d}
            </div>
          ))}
        </div>

        <div className="month-cal-grid">
          {cells.map((cell) => {
            const dayOutfits = byDate.get(cell.iso) ?? []
            const isToday = cell.iso === todayISO
            return (
              <div
                key={cell.iso + String(cell.inMonth)}
                className={
                  'month-cal-cell' +
                  (cell.inMonth ? '' : ' is-outside') +
                  (isToday ? ' is-today' : '')
                }
              >
                <div className="month-cal-daynum">
                  {cell.day === 1 && cell.inMonth
                    ? new Date(cursor.y, cursor.m, 1).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })
                    : cell.day}
                </div>
                <div className="month-cal-events">
                  {dayOutfits.map((outfit) => (
                    <DayOutfit key={outfit.id} outfit={outfit} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
