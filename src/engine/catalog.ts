import type { Provider } from './types'

/**
 * Catálogo mínimo del incremento 1: solo lo necesario para el conteo de entrada.
 * En el incremento 4 pasa a `data/catalog.json` con precios, esfuerzo y fuentes.
 */

export interface TokenizerInfo {
  id: string
  provider: Provider
  label: string
  /** Biblioteca o servicio que hace el conteo. */
  implementation: string
  /** Enlace a la fuente oficial de la que sale el tokenizador. */
  sourceUrl: string
}

export interface ModelInfo {
  id: string
  provider: Provider
  family: string
  label: string
  tier: 'chico' | 'medio' | 'grande'
  tokenizerId: string
  /**
   * true si hay documentación pública que confirma que el modelo usa ese
   * tokenizador. Si es false, el conteo es una suposición razonable.
   */
  tokenizerConfirmed: boolean
}

export const TOKENIZERS: Record<string, TokenizerInfo> = {
  o200k_base: {
    id: 'o200k_base',
    provider: 'openai',
    label: 'o200k_base',
    implementation: 'gpt-tokenizer (JavaScript, código abierto)',
    sourceUrl: 'https://github.com/openai/tiktoken',
  },
}

export const OPENAI_MODELS: ModelInfo[] = [
  {
    id: 'gpt-6-luna',
    provider: 'openai',
    family: 'GPT-6',
    label: 'Luna',
    tier: 'chico',
    tokenizerId: 'o200k_base',
    tokenizerConfirmed: false,
  },
  {
    id: 'gpt-6-sol',
    provider: 'openai',
    family: 'GPT-6',
    label: 'Sol',
    tier: 'medio',
    tokenizerId: 'o200k_base',
    tokenizerConfirmed: false,
  },
  {
    id: 'gpt-6-astra',
    provider: 'openai',
    family: 'GPT-6',
    label: 'Astra',
    tier: 'grande',
    tokenizerId: 'o200k_base',
    tokenizerConfirmed: false,
  },
]

export function modelsForTokenizer(tokenizerId: string): ModelInfo[] {
  return OPENAI_MODELS.filter((m) => m.tokenizerId === tokenizerId)
}
