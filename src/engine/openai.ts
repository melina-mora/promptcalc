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

/** Un trozo de texto del prompt y cuántos tokens ocupa. Casi siempre es 1. */
export interface TokenPiece {
  text: string
  tokens: number
}

/** Más de esto no se dibuja: 10.000 caracteres nunca llegan ahí, pero protege la interfaz. */
export const MAX_VIEWER_PIECES = 6000

/**
 * Parte el prompt en los tokens reales de o200k_base para poder mostrarlos.
 * Un carácter como un emoji puede repartirse en varios tokens: en ese caso se agrupan en un
 * solo trozo para no mostrar caracteres rotos, y `tokens` dice cuántos ocupa.
 */
export async function tokenizeOpenAI(text: string): Promise<TokenPiece[]> {
  const mod = await import('gpt-tokenizer/encoding/o200k_base')
  const options = { allowedSpecial: new Set<string>(), disallowedSpecial: new Set<string>() }
  const ids = mod.encode(text, options)
  const pieces: TokenPiece[] = []
  let pending: number[] = []
  for (const id of ids) {
    pending.push(id)
    const decoded = mod.decode(pending)
    if (decoded.endsWith('\uFFFD')) continue
    pieces.push({ text: decoded, tokens: pending.length })
    pending = []
  }
  if (pending.length > 0) pieces.push({ text: mod.decode(pending), tokens: pending.length })
  return pieces
}
