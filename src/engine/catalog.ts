import { CLAUDE_TOKENIZER_ID } from './claude'
import { CLAUDE_EFFORTS, CLAUDE_EFFORT_SOURCES, OPENAI_SOURCES } from './effort'
import type { EffortSupport } from './effort'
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
  /** Niveles de esfuerzo que acepta el modelo y cuál usa si no se indica ninguno. */
  effort: EffortSupport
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
  {
    id: 'gpt-6-luna', provider: 'openai', family: 'GPT-6', label: 'Luna', tier: 'chico', tokenizerId: 'o200k_base', tokenizerConfirmed: false,
    effort: { efforts: ['none', 'low', 'medium', 'high', 'xhigh', 'max'], defaultEffort: 'medium', listConfirmed: true, defaultConfirmed: true, sources: OPENAI_SOURCES },
  },
  {
    id: 'gpt-6-sol', provider: 'openai', family: 'GPT-6', label: 'Sol', tier: 'medio', tokenizerId: 'o200k_base', tokenizerConfirmed: false,
    effort: {
      efforts: ['low', 'medium', 'high', 'xhigh', 'max'], defaultEffort: 'medium', listConfirmed: false, defaultConfirmed: true,
      note: 'La documentación dice que Sol no acepta "sin razonamiento" ni "mínimo". No lista el resto de los niveles: asumimos que acepta de bajo a máximo.',
      sources: OPENAI_SOURCES,
    },
  },
  {
    id: 'gpt-6-astra', provider: 'openai', family: 'GPT-6', label: 'Astra', tier: 'grande', tokenizerId: 'o200k_base', tokenizerConfirmed: false,
    effort: {
      efforts: ['low', 'medium', 'high', 'xhigh', 'max'], defaultEffort: 'medium', listConfirmed: true, defaultConfirmed: false,
      note: 'La documentación no indica cuál es el nivel por defecto de Astra. Asumimos el medio, que es el de los otros modelos GPT-6.',
      sources: OPENAI_SOURCES,
    },
  },
]

// Anthropic documenta que los modelos desde Claude 4.7 en adelante comparten el tokenizador nuevo.
export const ANTHROPIC_MODELS: ModelInfo[] = [
  { id: 'claude-haiku-5-5', provider: 'anthropic', family: 'Claude', label: 'Haiku 5.5', tier: 'chico', tokenizerId: CLAUDE_TOKENIZER_ID, tokenizerConfirmed: true,
    effort: { efforts: CLAUDE_EFFORTS, defaultEffort: 'medium', listConfirmed: true, defaultConfirmed: true, sources: CLAUDE_EFFORT_SOURCES } },
  { id: 'claude-sonnet-5-5', provider: 'anthropic', family: 'Claude', label: 'Sonnet 5.5', tier: 'medio', tokenizerId: CLAUDE_TOKENIZER_ID, tokenizerConfirmed: true,
    effort: { efforts: CLAUDE_EFFORTS, defaultEffort: 'high', listConfirmed: true, defaultConfirmed: true, sources: CLAUDE_EFFORT_SOURCES } },
  { id: 'claude-opus-5-5', provider: 'anthropic', family: 'Claude', label: 'Opus 5.5', tier: 'grande', tokenizerId: CLAUDE_TOKENIZER_ID, tokenizerConfirmed: true,
    effort: { efforts: CLAUDE_EFFORTS, defaultEffort: 'medium', listConfirmed: true, defaultConfirmed: true, sources: CLAUDE_EFFORT_SOURCES } },
]

export const MODELS: ModelInfo[] = [...OPENAI_MODELS, ...ANTHROPIC_MODELS]

export function modelsForTokenizer(tokenizerId: string): ModelInfo[] {
  return MODELS.filter((m) => m.tokenizerId === tokenizerId)
}

export function modelById(id: string): ModelInfo {
  const model = MODELS.find((m) => m.id === id)
  if (!model) throw new Error(`Modelo desconocido: ${id}`)
  return model
}
