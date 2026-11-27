import {
  EFFORT_LABELS,
  EFFORT_ORDER,
  LENGTH_BASIS,
  LENGTH_TOKENS,
  MAX_OUTPUT_TOKENS,
  REASONING_MULTIPLIER,
  REASONING_MULTIPLIER_BASIS,
  TASK_BASIS,
  VERBOSITY_BASIS,
  VERBOSITY_MULTIPLIER,
  clampEffort,
  taskById,
} from './effort'
import type { EffortLevel, LengthPreset, Range, TaskId } from './effort'
import type { ModelInfo } from './catalog'
import type { SourceRef, SourceType } from './types'

/**
 * Escenarios de consumo de tokens.
 *
 *   entrada      = tokens del prompt (exacto en OpenAI, rango en Claude)
 *   razonamiento = base de la tarea en esfuerzo medio × multiplicador del esfuerzo
 *   salida       = longitud elegida × verbosidad del esfuerzo
 *   total        = entrada + razonamiento + salida
 *
 * Los razonamientos y la salida facturan como tokens de salida en ambos proveedores.
 * El mínimo y el máximo juntan los extremos de cada pieza: son los bordes de lo plausible,
 * no un intervalo de confianza.
 */

export type EffortChoice = EffortLevel | 'default'

export type OutputChoice = { kind: 'preset'; preset: LengthPreset } | { kind: 'manual'; tokens: number }

export interface ScenarioInput {
  model: ModelInfo
  /** Tokens de entrada: min, típico y máx. En un conteo exacto los tres son iguales. */
  input: Range
  effort: EffortChoice
  task: TaskId
  output: OutputChoice
}

export interface Breakdown {
  input: number
  reasoning: number
  output: number
  total: number
}

export type AssumptionId = 'input' | 'effort' | 'reasoning' | 'multiplier' | 'output' | 'verbosity'

export interface AssumptionRow {
  id: AssumptionId
  label: string
  /** Texto corto con el valor usado, ya formateado para mostrar. */
  value: string
  source: SourceType
  basis: string
  sources: SourceRef[]
}

export interface ScenarioResult {
  /** Nivel efectivamente usado, después de resolver "por defecto" y niveles no soportados. */
  effort: EffortLevel
  /** true si hubo que reemplazar el nivel pedido por no existir en el modelo. */
  effortAdjusted: boolean
  requestedEffort: EffortChoice
  outputBase: number
  min: Breakdown
  typical: Breakdown
  max: Breakdown
  assumptions: AssumptionRow[]
}

export function resolveEffort(model: ModelInfo, choice: EffortChoice): { effort: EffortLevel; adjusted: boolean } {
  if (choice === 'default') return { effort: model.effort.defaultEffort, adjusted: false }
  const effort = clampEffort(choice, model.effort.efforts)
  return { effort, adjusted: effort !== choice }
}

export function outputBaseTokens(output: OutputChoice): number {
  if (output.kind === 'preset') return LENGTH_TOKENS[output.preset]
  const n = Math.round(output.tokens)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(n, MAX_OUTPUT_TOKENS)
}

function breakdown(input: number, reasoning: number, output: number): Breakdown {
  const r = Math.round(reasoning)
  const o = Math.round(output)
  return { input: Math.round(input), reasoning: r, output: o, total: Math.round(input) + r + o }
}

export function computeScenario(params: ScenarioInput): ScenarioResult {
  const { model, input, task, output } = params
  const { effort, adjusted } = resolveEffort(model, params.effort)
  const taskInfo = taskById(task)
  const base = outputBaseTokens(output)
  const rMult = REASONING_MULTIPLIER[effort]
  const rBase = taskInfo.reasoningAtMedium

  const vMult = VERBOSITY_MULTIPLIER[effort]
  const at = (key: keyof Range) => breakdown(input[key], rBase[key] * rMult[key], base * vMult[key])

  const assumptions: AssumptionRow[] = [
    {
      id: 'input',
      label: 'Tokens de entrada',
      value: input.min === input.max ? `${input.typical}` : `${input.min} a ${input.max}`,
      source: model.provider === 'openai' ? 'oficial' : 'supuesto',
      basis:
        model.provider === 'openai'
          ? 'Conteo exacto con o200k_base. Es el mismo en los tres escenarios.'
          : 'Estimación con razón por tipo de contenido sobre el conteo exacto de o200k_base.',
      sources: [],
    },
    {
      id: 'effort',
      label: 'Esfuerzo',
      value:
        params.effort === 'default'
          ? `${EFFORT_LABELS[effort]} (por defecto de ${model.label})`
          : adjusted
            ? `${EFFORT_LABELS[effort]} (${model.label} no acepta ${EFFORT_LABELS[params.effort as EffortLevel].toLowerCase()})`
            : EFFORT_LABELS[effort],
      source: model.effort.listConfirmed && (params.effort !== 'default' || model.effort.defaultConfirmed) ? 'oficial' : 'supuesto',
      basis:
        (model.effort.listConfirmed
          ? 'Los niveles que acepta el modelo salen de su documentación oficial.'
          : 'La documentación oficial no lista todos los niveles de este modelo.') +
        (params.effort === 'default' && !model.effort.defaultConfirmed ? ' El nivel por defecto es una suposición.' : '') +
        (model.effort.note ? ` ${model.effort.note}` : ''),
      sources: model.effort.sources,
    },
    {
      id: 'reasoning',
      label: 'Razonamiento base de la tarea',
      value: `${nf.format(rBase.min)} a ${nf.format(rBase.max)} tokens en esfuerzo medio (típico ${nf.format(rBase.typical)})`,
      source: TASK_BASIS.source,
      basis: TASK_BASIS.basis,
      sources: TASK_BASIS.sources,
    },
    {
      id: 'multiplier',
      label: 'Multiplicador por esfuerzo',
      value: perLevelText(REASONING_MULTIPLIER),
      source: REASONING_MULTIPLIER_BASIS.source,
      basis: REASONING_MULTIPLIER_BASIS.basis,
      sources: REASONING_MULTIPLIER_BASIS.sources,
    },
    {
      id: 'output',
      label: 'Longitud de la respuesta',
      value: `${base} tokens`,
      source: 'supuesto',
      basis: output.kind === 'preset' ? LENGTH_BASIS.basis : 'Valor escrito por ti.',
      sources: output.kind === 'preset' ? LENGTH_BASIS.sources : [],
    },
    {
      id: 'verbosity',
      label: 'Efecto del esfuerzo en la respuesta',
      value: perLevelText(VERBOSITY_MULTIPLIER),
      source: VERBOSITY_BASIS.source,
      basis: VERBOSITY_BASIS.basis,
      sources: VERBOSITY_BASIS.sources,
    },
  ]

  return {
    effort,
    effortAdjusted: adjusted,
    requestedEffort: params.effort,
    outputBase: base,
    min: at('min'),
    typical: at('typical'),
    max: at('max'),
    assumptions,
  }
}

const nf = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

/** Valor típico por nivel, por ejemplo "Bajo ×0,5 · Medio ×1 · Alto ×2". No depende del nivel elegido. */
function perLevelText(table: Record<EffortLevel, Range>): string {
  return EFFORT_ORDER.filter((level) => level !== 'none')
    .map((level) => `${EFFORT_LABELS[level]} ×${nf.format(table[level].typical)}`)
    .join(' · ')
}
