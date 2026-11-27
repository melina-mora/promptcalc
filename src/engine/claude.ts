import type { ClaudeRatio, ContentType, SourceRef, TokenEstimate } from './types'

/**
 * Anthropic no publica el tokenizador de sus modelos nuevos, así que el conteo de Claude
 * se estima a partir del conteo exacto de o200k_base y una razón por tipo de contenido.
 *
 * Las razones salen de mediciones públicas de terceros hechas contra el endpoint oficial
 * de conteo de Anthropic. Por eso se etiquetan "Supuesto" y no "Medido". Cuando haya una
 * calibración propia (incremento 5) pasarán a "Medido".
 */

const PLAYCODE: SourceRef = {
  label: 'Playcode: precio real de los modelos de frontera (julio a septiembre de 2026)',
  url: 'https://playcode.io/blog/real-price-of-frontier-models',
}
const SAVI: SourceRef = {
  label: 'Tokens por palabra en 7 idiomas, GPT-5 vs Claude (DEV Community)',
  url: 'https://dev.to/savi444/tokens-per-word-gpt-5-vs-claude-vs-gpt-4-measured-across-7-languages-4419',
}

export const CLAUDE_RATIOS: Record<ContentType, ClaudeRatio> = {
  'prosa-en': {
    min: 1.36,
    typical: 1.4,
    max: 1.61,
    confidence: 'media',
    basis:
      'Típico: 1,40 medido en un texto de 2.115 caracteres. Mínimo: extremo bajo del rango 1,36 a 1,42 que Playcode reporta para prosa, HTML y JSON. Máximo: 1,61 medido en un pasaje de 94 palabras.',
    sources: [PLAYCODE, SAVI],
  },
  'prosa-es': {
    min: 1.4,
    typical: 1.6,
    max: 1.8,
    confidence: 'baja',
    basis:
      'Hay una sola medición pública en español: 1,79 en un pasaje de 107 palabras. Máximo: ese valor. Mínimo: la razón típica del inglés, suponiendo que el español no sale mejor parado. Típico: punto medio.',
    sources: [SAVI, PLAYCODE],
  },
  codigo: {
    min: 1.5,
    typical: 1.58,
    max: 1.73,
    confidence: 'media',
    basis:
      'Medido en cuatro archivos: Python 1,50, JavaScript 1,52, Rust 1,58 y TypeScript 1,73. Típico: promedio de los cuatro. Hay reportes informales de hasta 2 veces en bases de código grandes.',
    sources: [PLAYCODE],
  },
  datos: {
    min: 1.36,
    typical: 1.4,
    max: 1.52,
    confidence: 'baja',
    basis:
      'HTML medido en 1,36. Para JSON no hay medición directa contra o200k_base: se usa el rango de prosa, HTML y JSON del mismo informe (1,36 a 1,42) y se amplía hasta el valor de JavaScript (1,52).',
    sources: [PLAYCODE],
  },
  cjk: {
    min: 1.44,
    typical: 1.49,
    max: 1.53,
    confidence: 'media',
    basis: 'Medido en chino: 1,44 en prosa y 1,53 en chat. Típico: punto medio.',
    sources: [PLAYCODE],
  },
}

export const CLAUDE_TOKENIZER_ID = 'claude-4.7+'

/** Estima los tokens de entrada de Claude a partir del conteo exacto de o200k_base. */
export function estimateClaudeTokens(o200kTokens: number, chars: number, contentType: ContentType): TokenEstimate {
  const ratio = CLAUDE_RATIOS[contentType]
  return {
    min: Math.round(o200kTokens * ratio.min),
    typical: Math.round(o200kTokens * ratio.typical),
    max: Math.round(o200kTokens * ratio.max),
    chars,
    contentType,
    ratio,
    method: 'estimado',
    source: 'supuesto',
    tokenizer: CLAUDE_TOKENIZER_ID,
  }
}
