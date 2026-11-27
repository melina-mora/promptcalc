import type { CountMethod, SourceRef, SourceType, TokenEstimate } from './types'

/** Familia de tokenizador de ctok que se usa para Haiku, Sonnet y Opus 5.5. */
const CTOK_FAMILY = 'v4.8'

/** El port de ctok y su vocabulario se descargan juntos, y solo cuando se necesitan. */
const loadCounter = () => import('./ctok').then((mod) => mod.loadCtok(CTOK_FAMILY))

export const CROSS_CHECK_TOKENIZER = 'ctok 1.4.0 (familia v4.8)'

export const CROSS_CHECK_SOURCES: SourceRef[] = [
  { label: 'ctok: reconstrucción no oficial del conteo de Claude (MIT)', url: 'https://github.com/sanderland/ctok' },
  {
    label: 'Sobre la biología del tokenizador de Claude (investigación detrás de ctok)',
    url: 'https://tokencontributions.substack.com/p/on-the-biology-of-claudes-tokenizer',
  },
]

/** Conteo de tokens de Claude reconstruido sin la API. No es oficial: sirve para contrastar el rango. */
export interface ClaudeCrossCheck {
  tokens: number
  chars: number
  method: Extract<CountMethod, 'reconstruido'>
  source: Extract<SourceType, 'tercero'>
  tokenizer: string
}

/** Posición del conteo de ctok respecto del rango estimado. */
export type CrossCheckVerdict = 'dentro' | 'por-debajo' | 'por-encima'

export interface CrossCheckComparison {
  verdict: CrossCheckVerdict
  /** Valor típico estimado menos el conteo de ctok. Positivo: la estimación se pasa. */
  difference: number
  /** La misma diferencia como porcentaje del conteo de ctok. Nulo si ctok cuenta cero. */
  differencePct: number | null
}

export function emptyCrossCheck(): ClaudeCrossCheck {
  return { tokens: 0, chars: 0, method: 'reconstruido', source: 'tercero', tokenizer: CROSS_CHECK_TOKENIZER }
}

/** Descarga el vocabulario de ctok en segundo plano (unos 45 KB comprimidos) sin esperar el resultado. */
export function preloadCrossCheck(): void {
  loadCounter().catch(() => {})
}

/** Cuenta los tokens del texto como lo haría Claude, según ctok. Excluye el envoltorio fijo del mensaje. */
export async function countClaudeCrossCheck(text: string): Promise<ClaudeCrossCheck> {
  const counter = await loadCounter()
  return { ...emptyCrossCheck(), tokens: counter.countContent(text), chars: text.length }
}

/** Compara el conteo reconstruido con el rango estimado de Claude. */
export function compareWithEstimate(check: ClaudeCrossCheck, estimate: TokenEstimate): CrossCheckComparison {
  const verdict: CrossCheckVerdict =
    check.tokens < estimate.min ? 'por-debajo' : check.tokens > estimate.max ? 'por-encima' : 'dentro'
  const difference = estimate.typical - check.tokens
  return {
    verdict,
    difference,
    differencePct: check.tokens > 0 ? (difference / check.tokens) * 100 : null,
  }
}
