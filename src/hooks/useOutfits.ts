import { useCallback, useEffect, useState } from 'react'
import { listInspirations, listOutfits } from '../db'
import type { Inspiration, Outfit } from '../types'

export function useOutfits() {
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [inspirations, setInspirations] = useState<Inspiration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [o, i] = await Promise.all([listOutfits(), listInspirations()])
      setOutfits(o)
      setInspirations(i)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load journal')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { outfits, inspirations, loading, error, refresh }
}
