import { useCallback, useState } from 'react'

/** State kept in the browser's storage under one key. A broken or missing value falls back to `initial`. */
export function useLocal<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : initial } catch { return initial }
  })
  const set = useCallback((v: T) => {
    setValue(v)
    try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private mode or full: it still works until the page closes */ }
  }, [key])
  return [value, set]
}
