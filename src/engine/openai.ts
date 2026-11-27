import type { TokenCount } from './types'

type Counter = (text: string) => number

let counterPromise: Promise<Counter> | null = null

/**
 * Carga el tokenizador o200k_base solo la primera vez que se necesita.
 * El vocabulario pesa bastante, así que no entra en el paquete inicial.
 */
export function loadO200kCounter(): Promise<Counter> {
  if (!counterPromise) {
    counterPromise = import('gpt-tokenizer/encoding/o200k_base')
      .then((mod) => {
        // Sets vacíos: un texto como "<|endoftext|>" se cuenta como texto
        // normal en vez de lanzar un error.
        const options = { allowedSpecial: new Set<string>(), disallowedSpecial: new Set<string>() }
        return (text: string) => mod.countTokens(text, options)
      })
      .catch((error) => {
        // Permite reintentar si falló la descarga.
        counterPromise = null
        throw error
      })
  }
  return counterPromise
}

/** Cuenta los tokens de entrada de un prompt con o200k_base (conteo exacto). */
export async function countOpenAITokens(text: string): Promise<TokenCount> {
  const count = await loadO200kCounter()
  return {
    tokens: count(text),
    chars: text.length,
    method: 'exacto',
    source: 'oficial',
    tokenizer: 'o200k_base',
  }
}
