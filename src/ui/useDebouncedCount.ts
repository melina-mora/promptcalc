import { useEffect, useState } from 'react'

export type AsyncCount<T> =
  | { status: 'ready'; result: T }
  | { status: 'loading'; result: T | null }
  | { status: 'error'; result: T | null }

const DEBOUNCE_MS = 120

/**
 * Corre un conteo asíncrono mientras el usuario escribe, sin bloquear la escritura.
 * `count` y `empty` deben ser estables (funciones o constantes de módulo).
 */
export function useDebouncedCount<T>(
  text: string,
  retryKey: number,
  count: (text: string) => Promise<T>,
  empty: T,
): AsyncCount<T> {
  const [state, setState] = useState<AsyncCount<T>>({ status: 'ready', result: empty })

  useEffect(() => {
    // Un texto vacío no necesita descargar ningún tokenizador.
    if (text === '') {
      setState({ status: 'ready', result: empty })
      return
    }
    let cancelled = false
    setState((prev) => ({ status: 'loading', result: prev.result }))
    const timer = setTimeout(() => {
      count(text)
        .then((result) => {
          if (!cancelled) setState({ status: 'ready', result })
        })
        .catch(() => {
          if (!cancelled) setState((prev) => ({ status: 'error', result: prev.result }))
        })
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [text, retryKey, count, empty])

  return state
}
