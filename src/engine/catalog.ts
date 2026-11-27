import { CLAUDE_TOKENIZER_ID } from './claude'
import type { Provider } from './types'

/**
 * Catálogo mínimo: solo lo necesario para el conteo de entrada.
 * En el incremento 4 pasa a `data/catalog.json` con precios, esfuerzo y fuentes.
 */

export interface TokenizerInfo {
  id: string
  provider: Provider
  label: string
  /** Biblioteca o método que hace el conteo. */
  implementation: string
  /** Enlace a la fuente oficial de la que sale el tokenizador o su descripción. */
  sourceUrl: string
  sourceLabel: string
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
    sourceLabel: 'tiktoken (OpenAI)',
  },
  [CLAUDE_TOKENIZER_ID]: {
    id: CLAUDE_TOKENIZER_ID,
    provider: 'anthropic',
    label: 'Tokenizador de Claude 4.7 en adelante',
    implementation: 'estimación a partir de o200k_base',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    sourceLabel: 'Precios de Claude (Anthropic)',
  },
}

export const OPENAI_MODELS: ModelInfo[] = [
  { id: 'gpt-6-luna', provider: 'openai', family: 'GPT-6', label: 'Luna', tier: 'chico', tokenizerId: 'o200k_base', tokenizerConfirmed: false },
  { id: 'gpt-6-sol', provider: 'openai', family: 'GPT-6', label: 'Sol', tier: 'medio', tokenizerId: 'o200k_base', tokenizerConfirmed: false },
  { id: 'gpt-6-astra', provider: 'openai', family: 'GPT-6', label: 'Astra', tier: 'grande', tokenizerId: 'o200k_base', tokenizerConfirmed: false },
]

// Anthropic documenta que los modelos desde Claude 4.7 en adelante comparten el tokenizador nuevo.
export const ANTHROPIC_MODELS: ModelInfo[] = [
  { id: 'claude-haiku-5-5', provider: 'anthropic', family: 'Claude', label: 'Haiku 5.5', tier: 'chico', tokenizerId: CLAUDE_TOKENIZER_ID, tokenizerConfirmed: true },
  { id: 'claude-sonnet-5-5', provider: 'anthropic', family: 'Claude', label: 'Sonnet 5.5', tier: 'medio', tokenizerId: CLAUDE_TOKENIZER_ID, tokenizerConfirmed: true },
  { id: 'claude-opus-5-5', provider: 'anthropic', family: 'Claude', label: 'Opus 5.5', tier: 'grande', tokenizerId: CLAUDE_TOKENIZER_ID, tokenizerConfirmed: true },
]

export const MODELS: ModelInfo[] = [...OPENAI_MODELS, ...ANTHROPIC_MODELS]

export function modelsForTokenizer(tokenizerId: string): ModelInfo[] {
  return MODELS.filter((m) => m.tokenizerId === tokenizerId)
}
