import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, api } from '../lib/api'

type Query = Record<string, string | number | boolean | undefined | null>

export const useFetch = <T,>(path: string | null, query?: Query) => {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [loading, setLoading] = useState(Boolean(path))
  const [version, setVersion] = useState(0)
  const queryKey = JSON.stringify(query ?? {})
  const queryRef = useRef(query)
  queryRef.current = query

  useEffect(() => {
    if (!path) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    api
      .get<T>(path, queryRef.current, controller.signal)
      .then((result) => setData(result))
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err instanceof ApiError ? err : new ApiError(0, err.message))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [path, queryKey, version])

  const refetch = useCallback(() => setVersion((v) => v + 1), [])

  return { data, setData, error, loading, refetch }
}
