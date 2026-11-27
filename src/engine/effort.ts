import type { SourceRef, SourceType } from './types'

/**
 * Esfuerzo de razonamiento y supuestos de salida.
 *
 * Ningún proveedor publica cuántos tokens de razonamiento consume cada nivel.
 * Todo lo numérico de este archivo es un supuesto construido con mediciones públicas
 * de terceros, y cada fila dice de dónde sale. Se reemplaza por mediciones propias
 * si más adelante se hacen (ver docs/PLAN.md).
 */

export type EffortLevel = 'none' | 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export const EFFORT_ORDER: EffortLevel[] = ['none', 'low', 'medium', 'high', 'xhigh', 'max']

export const EFFORT_LABELS: Record<EffortLevel, string> = {
  none: 'Sin razonamiento',
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
  xhigh: 'Muy alto',
  max: 'Máximo',
}

/** Qué tan profundo razona el modelo, de 0 a 5. Es una escala cualitativa, no una nota de calidad. */
export const EFFORT_DEPTH: Record<EffortLevel, number> = { none: 0, low: 1, medium: 2, high: 3, xhigh: 4, max: 5 }

export interface Range {
  min: number
  typical: number
  max: number
}

export interface AssumptionBasis {
  source: SourceType
  basis: string
  sources: SourceRef[]
}

const DEVTO: SourceRef = {
  label: 'Reasoning Effort: Low, Medium, High (DEV Community)',
  url: 'https://dev.to/gabrielanhaia/reasoning-effort-low-medium-high-when-each-setting-actually-pays-off-36cp',
}
const MINE_ODYSSEY: SourceRef = {
  label: 'Mine Odyssey, apéndice D.3 (arXiv)',
  url: 'https://arxiv.org/pdf/2610.11328',
}
const ANTHROPIC_EFFORT: SourceRef = {
  label: 'Effort (documentación de Claude)',
  url: 'https://platform.claude.com/docs/en/build-with-claude/effort',
}
const OPENAI_REASONING: SourceRef = {
  label: 'Reasoning models (documentación de OpenAI)',
  url: 'https://developers.openai.com/docs/guides/reasoning',
}
const EMERGENT: SourceRef = {
  label: 'Claude Opus 5.5: high vs low effort (Emergent)',
  url: 'https://emergent.sh/learn/claude-opus-5-5-high-vs-low-effort',
}

// ---------------------------------------------------------------------------
// Multiplicador de razonamiento por esfuerzo, relativo al nivel medio.
// ---------------------------------------------------------------------------

export const REASONING_MULTIPLIER: Record<EffortLevel, Range> = {
  none: { min: 0, typical: 0, max: 0 },
  low: { min: 0.25, typical: 0.5, max: 0.75 },
  medium: { min: 1, typical: 1, max: 1 },
  high: { min: 1.4, typical: 2, max: 4 },
  xhigh: { min: 1.9, typical: 3, max: 6 },
  max: { min: 2.5, typical: 4.5, max: 9 },
}

export const REASONING_MULTIPLIER_BASIS: AssumptionBasis = {
  source: 'supuesto',
  basis:
    'Ni OpenAI ni Anthropic publican cifras por nivel. Tomamos dos mediciones de terceros: en tareas con agentes, Claude Opus 5 pasó de 73,2 mil a 249,9 mil tokens de salida entre bajo y máximo (3,4 veces), con 101,5 mil en medio y 144,8 mil en alto. Una guía de un desarrollador reporta de 1 a 4 mil tokens de razonamiento en medio y de 4 a 20 mil en alto. El mínimo sale de la primera medición, el máximo de la segunda y el típico queda en el medio. Los niveles muy alto y máximo están interpolados y extrapolados: son los menos confiables. Se aplica el mismo cuadro a OpenAI y a Claude porque no hay datos por proveedor.',
  sources: [MINE_ODYSSEY, DEVTO, EMERGENT],
}

// ---------------------------------------------------------------------------
// Tareas: tokens de razonamiento en esfuerzo medio y longitud de salida sugerida.
// ---------------------------------------------------------------------------

export type TaskId = 'clasificar' | 'resumir' | 'redactar' | 'codigo' | 'analizar'
export type LengthPreset = 'corta' | 'media' | 'larga'

export interface TaskInfo {
  id: TaskId
  label: string
  description: string
  /** Tokens de razonamiento en esfuerzo medio. */
  reasoningAtMedium: Range
  /** Longitud de salida sugerida para esta tarea. */
  suggestedLength: LengthPreset
}

export const TASKS: TaskInfo[] = [
  {
    id: 'clasificar',
    label: 'Clasificar',
    description: 'Etiquetar, extraer un dato o responder sí o no.',
    reasoningAtMedium: { min: 100, typical: 250, max: 500 },
    suggestedLength: 'corta',
  },
  {
    id: 'resumir',
    label: 'Resumir',
    description: 'Condensar un texto conservando lo importante.',
    reasoningAtMedium: { min: 200, typical: 400, max: 800 },
    suggestedLength: 'media',
  },
  {
    id: 'redactar',
    label: 'Redactar',
    description: 'Escribir un correo, un post o un texto nuevo.',
    reasoningAtMedium: { min: 250, typical: 500, max: 1000 },
    suggestedLength: 'media',
  },
  {
    id: 'codigo',
    label: 'Código',
    description: 'Escribir, corregir o explicar código.',
    reasoningAtMedium: { min: 1000, typical: 2000, max: 4000 },
    suggestedLength: 'larga',
  },
  {
    id: 'analizar',
    label: 'Analizar',
    description: 'Razonar sobre datos, comparar opciones o argumentar.',
    reasoningAtMedium: { min: 1000, typical: 2000, max: 4000 },
    suggestedLength: 'larga',
  },
]

export const TASK_BASIS: AssumptionBasis = {
  source: 'supuesto',
  basis:
    'Una guía de un desarrollador reporta que, en esfuerzo medio, el razonamiento ronda unos cientos de tokens en tareas fáciles y de 1 a 4 mil en las difíciles. Asignamos las tareas de clasificar, resumir y redactar al lado fácil y las de código y análisis al lado difícil. Los valores exactos dentro de cada rango son nuestra elección.',
  sources: [DEVTO, OPENAI_REASONING],
}

export function taskById(id: TaskId): TaskInfo {
  const task = TASKS.find((t) => t.id === id)
  if (!task) throw new Error(`Tarea desconocida: ${id}`)
  return task
}

// ---------------------------------------------------------------------------
// Longitud de la respuesta visible.
// ---------------------------------------------------------------------------

export const LENGTH_TOKENS: Record<LengthPreset, number> = { corta: 150, media: 500, larga: 1500 }

export const LENGTH_LABELS: Record<LengthPreset, string> = { corta: 'Corta', media: 'Media', larga: 'Larga' }

export const LENGTH_BASIS: AssumptionBasis = {
  source: 'supuesto',
  basis:
    'Tres tamaños de referencia que elegimos nosotros: una respuesta corta (un párrafo), una media (media página) y una larga (una página y media). Si conoces la longitud que espera tu caso, escríbela a mano.',
  sources: [],
}

/** Máximo de tokens de salida que se acepta en el campo manual. */
export const MAX_OUTPUT_TOKENS = 128_000

// ---------------------------------------------------------------------------
// Verbosidad: cuánto cambia la longitud visible con el esfuerzo.
// ---------------------------------------------------------------------------

export const VERBOSITY_MULTIPLIER: Record<EffortLevel, Range> = {
  none: { min: 1, typical: 1, max: 1 },
  low: { min: 0.8, typical: 0.9, max: 1 },
  medium: { min: 1, typical: 1, max: 1 },
  high: { min: 1, typical: 1, max: 1.1 },
  xhigh: { min: 1, typical: 1.05, max: 1.2 },
  max: { min: 1, typical: 1.1, max: 1.25 },
}

export const VERBOSITY_BASIS: AssumptionBasis = {
  source: 'supuesto',
  basis:
    'La documentación de Claude dice que el esfuerzo afecta a todos los tokens, pero también que en algunos modelos controla el volumen de razonamiento y no el largo de la respuesta visible. Por eso el efecto es pequeño: algo menos en bajo y algo más en los niveles altos.',
  sources: [ANTHROPIC_EFFORT],
}

// ---------------------------------------------------------------------------
// Soporte de niveles por modelo.
// ---------------------------------------------------------------------------

export interface EffortSupport {
  efforts: EffortLevel[]
  defaultEffort: EffortLevel
  /** true si la documentación oficial confirma la lista de niveles. */
  listConfirmed: boolean
  /** true si la documentación oficial confirma el valor por defecto. */
  defaultConfirmed: boolean
  note?: string
  sources: SourceRef[]
}

export const CLAUDE_EFFORTS: EffortLevel[] = ['low', 'medium', 'high', 'xhigh', 'max']

export const OPENAI_SOURCES: SourceRef[] = [
  OPENAI_REASONING,
  { label: 'GPT-6 Luna (documentación de OpenAI)', url: 'https://developers.openai.com/api/docs/models/gpt-6-luna' },
  { label: 'GPT-6 Astra (documentación de OpenAI)', url: 'https://developers.openai.com/api/docs/models/gpt-6-astra' },
]

export const CLAUDE_EFFORT_SOURCES: SourceRef[] = [ANTHROPIC_EFFORT]

/** Si el nivel pedido no existe en el modelo, usa el más cercano que sí. `none` sube a `low`. */
export function clampEffort(level: EffortLevel, supported: EffortLevel[]): EffortLevel {
  if (supported.includes(level)) return level
  const target = EFFORT_ORDER.indexOf(level)
  const candidates = supported.slice().sort((a, b) => {
    const da = Math.abs(EFFORT_ORDER.indexOf(a) - target)
    const db = Math.abs(EFFORT_ORDER.indexOf(b) - target)
    // A igual distancia, el nivel mayor: nunca subestimar el razonamiento.
    return da - db || EFFORT_ORDER.indexOf(b) - EFFORT_ORDER.indexOf(a)
  })
  return candidates[0]
}
