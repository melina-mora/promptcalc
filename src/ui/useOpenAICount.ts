import { useEffect, useState } from 'react'
import { countOpenAITokens } from '../engine'
import type { TokenCount } from '../engine'

export type CountState =
  | { status: 'ready'; result: TokenCount }
  | { status: 'loading'; result: TokenCount | null }
  | { status: 'error'; result: TokenCount | null }

const EMPTY: TokenCount = {
  tokens: 0,
  chars: 0,
  method: 'exacto',
  source: 'oficial',
  tokenizer: 'o200k_base',
}

const DEBOUNCE_MS = 120

/** Cuenta tokens de OpenAI mientras el usuario escribe, sin bloquear la escritura. */
export function useOpenAICount(text: string, retryKey = 0): CountState {
  const [state, setState] = useState<CountState>({ status: 'ready', result: EMPTY })

  useEffect(() => {
    // Un texto vacío no necesita descargar el tokenizador.
    if (text === '') {
      setState({ status: 'ready', result: EMPTY })
      return
    }
    let cancelled = false
    setState((prev) => ({ status: 'loading', result: prev.result }))
    const timer = setTimeout(() => {
      countOpenAITokens(text)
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
  }, [text, retryKey])

  return state
}
