import { useId, useState } from 'react'
import {
  ANTHROPIC_MODELS,
  EFFORT_DEPTH,
  EFFORT_LABELS,
  EFFORT_ORDER,
  LENGTH_LABELS,
  LENGTH_TOKENS,
  MAX_OUTPUT_TOKENS,
  OPENAI_MODELS,
  TASKS,
  computeScenario,
  taskById,
} from '../engine'
import type { EffortChoice, EffortLevel, LengthPreset, ModelInfo, Range, ScenarioResult, TaskId, TokenEstimate } from '../engine'
import { AssumptionsTable } from './AssumptionsTable'
import { formatInt } from './format'

interface Props {
  /** Conteo exacto de OpenAI para el prompt actual. */
  openaiTokens: number
  /** Estimación de Claude para el prompt actual, o null si todavía no hay. */
  claudeEstimate: TokenEstimate | null
}

type LengthChoice = LengthPreset | 'manual'

const PRESETS: LengthPreset[] = ['corta', 'media', 'larga']

/** Qué tan profundo razona el modelo. Es una escala cualitativa: no mide la calidad de la respuesta. */
function ReasoningDepth({ effort }: { effort: EffortLevel }) {
  const depth = EFFORT_DEPTH[effort]
  return (
    <p className="depth" data-testid="reasoning-depth">
      <span className="depth-label">Profundidad de razonamiento</span>
      <span className="depth-pips" role="img" aria-label={`${depth} de 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={n <= depth ? 'pip pip-on' : 'pip'} />
        ))}
      </span>
      <span className="depth-value">{EFFORT_LABELS[effort]}</span>
    </p>
  )
}

function StackedBar({ result, scale }: { result: ScenarioResult; scale: number }) {
  const pct = (n: number) => `${(n / scale) * 100}%`
  const t = result.typical
  return (
    <div className="stack" aria-hidden="true">
      <div className="stack-track">
        <span className="seg seg-input" style={{ width: pct(t.input) }} />
        <span className="seg seg-reasoning" style={{ width: pct(t.reasoning) }} />
        <span className="seg seg-output" style={{ width: pct(t.output) }} />
      </div>
      <div className="stack-range">
        <span className="stack-whisker" style={{ left: pct(result.min.total), width: `calc(${pct(result.max.total)} - ${pct(result.min.total)})` }} />
      </div>
    </div>
  )
}

function ScenarioTable({ result, id }: { result: ScenarioResult; id: string }) {
  const rows: { key: 'input' | 'reasoning' | 'output' | 'total'; label: string }[] = [
    { key: 'input', label: 'Entrada' },
    { key: 'reasoning', label: 'Razonamiento' },
    { key: 'output', label: 'Respuesta' },
    { key: 'total', label: 'Total' },
  ]
  return (
    <table className="scenario-table">
      <caption className="sr-only">Tres escenarios de consumo</caption>
      <thead>
        <tr>
          <th scope="col">Tokens</th>
          <th scope="col">Mínimo</th>
          <th scope="col">Típico</th>
          <th scope="col">Máximo</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className={row.key === 'total' ? 'row-total' : undefined}>
            <th scope="row">{row.label}</th>
            {(['min', 'typical', 'max'] as const).map((s) => (
              <td key={s} data-testid={`${id}-${row.key}-${s}`}>
                {formatInt(result[s][row.key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ScenarioCard({ id, provider, model, result, scale }: { id: string; provider: string; model: ModelInfo; result: ScenarioResult; scale: number }) {
  const perModel = result.assumptions.filter((a) => a.id === 'input' || a.id === 'effort')
  const requested = result.requestedEffort !== 'default' ? EFFORT_LABELS[result.requestedEffort as EffortLevel] : null
  return (
    <article className="panel scenario-card" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="panel-title">
        {provider} {model.label}
      </h3>
      <div className="big-number" aria-live="polite">
        <span className="approx" aria-hidden="true">
          ≈
        </span>
        <span data-testid={`${id}-total`} className="big-value big-value-scenario">
          {formatInt(result.typical.total)}
        </span>
        <span className="big-label">tokens en total</span>
      </div>
      <p className="range-text">
        Entre <strong>{formatInt(result.min.total)}</strong> y <strong>{formatInt(result.max.total)}</strong>
      </p>
      <StackedBar result={result} scale={scale} />
      <ul className="stack-legend">
        <li>
          <i className="legend-swatch seg-input" /> Entrada <strong>{formatInt(result.typical.input)}</strong>
        </li>
        <li>
          <i className="legend-swatch seg-reasoning" /> Razonamiento <strong>{formatInt(result.typical.reasoning)}</strong>
        </li>
        <li>
          <i className="legend-swatch seg-output" /> Respuesta <strong>{formatInt(result.typical.output)}</strong>
        </li>
      </ul>
      <p className="hint">
        Esfuerzo: <strong data-testid={`${id}-effort`}>{EFFORT_LABELS[result.effort]}</strong>
        {result.requestedEffort === 'default' ? ' (el que usa el modelo si no se indica)' : ''}
      </p>
      {result.effortAdjusted && requested && (
        <p className="notice notice-info" role="status">
          {model.label} no acepta «{requested}». Usamos «{EFFORT_LABELS[result.effort]}», el nivel más cercano.
        </p>
      )}
      <ReasoningDepth effort={result.effort} />
      <ScenarioTable result={result} id={id} />
      <details className="how">
        <summary>Supuestos de este modelo</summary>
        <AssumptionsTable rows={perModel} />
      </details>
    </article>
  )
}

interface ChoiceGroupProps<T extends string> {
  legend: string
  name: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

function ChoiceGroup<T extends string>({ legend, name, value, options, onChange }: ChoiceGroupProps<T>) {
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      <div className="choices">
        {options.map((o) => (
          <label key={o.value} className="choice">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const exact = (n: number): Range => ({ min: n, typical: n, max: n })

export function ScenarioPanel({ openaiTokens, claudeEstimate }: Props) {
  const uid = useId()
  const [task, setTask] = useState<TaskId>('resumir')
  // null significa "sigue la sugerencia de la tarea".
  const [lengthChoice, setLengthChoice] = useState<LengthChoice | null>(null)
  const [manual, setManual] = useState('300')
  const [effort, setEffort] = useState<EffortChoice>('default')
  const [openaiId, setOpenaiId] = useState('gpt-6-sol')
  const [claudeId, setClaudeId] = useState('claude-sonnet-5-5')

  const taskInfo = taskById(task)
  const length: LengthChoice = lengthChoice ?? taskInfo.suggestedLength
  const manualTokens = Number.parseInt(manual, 10)
  const output = length === 'manual' ? ({ kind: 'manual', tokens: manualTokens } as const) : ({ kind: 'preset', preset: length } as const)

  const openaiModel = OPENAI_MODELS.find((m) => m.id === openaiId) ?? OPENAI_MODELS[0]
  const claudeModel = ANTHROPIC_MODELS.find((m) => m.id === claudeId) ?? ANTHROPIC_MODELS[0]

  // El cálculo es puro y barato: se rehace en cada render.
  const openai = computeScenario({ model: openaiModel, input: exact(openaiTokens), effort, task, output })
  const claudeInput: Range = claudeEstimate
    ? { min: claudeEstimate.min, typical: claudeEstimate.typical, max: claudeEstimate.max }
    : exact(0)
  const claude = computeScenario({ model: claudeModel, input: claudeInput, effort, task, output })

  // Las dos barras comparten escala para que se puedan comparar a simple vista.
  const scale = Math.max(openai.max.total, claude.max.total, 1) * 1.05

  const manualInvalid = length === 'manual' && (!Number.isFinite(manualTokens) || manualTokens < 0 || manualTokens > MAX_OUTPUT_TOKENS)
  const taskId = `${uid}-task`
  const effortId = `${uid}-effort`
  const manualId = `${uid}-manual`

  const effortOptions: { value: EffortChoice; label: string }[] = [
    { value: 'default', label: 'Por defecto de cada modelo' },
    ...EFFORT_ORDER.map((level) => ({ value: level, label: EFFORT_LABELS[level] })),
  ]

  return (
    <section className="panel scenario" aria-labelledby="scenario-title">
      <header className="result-head">
        <h2 id="scenario-title" className="panel-title">
          Tu escenario
        </h2>
        <span className="badges">
          <span className="badge badge-estimated" title="El razonamiento y la respuesta no se pueden saber de antemano: son estimaciones">
            Estimado
          </span>
          <span className="badge badge-assumption" title="Los multiplicadores salen de mediciones públicas de terceros, no de una fuente oficial">
            Supuesto
          </span>
        </span>
      </header>
      <p className="hint">
        El prompt es solo una parte del gasto. El modelo también <strong>razona</strong> antes de responder y luego escribe la{' '}
        <strong>respuesta</strong>; esas dos partes se facturan como tokens de salida. Cambia las opciones y mira cuánto se mueve el
        total.
      </p>

      <div className="controls">
        <div className="field">
          <label htmlFor={taskId}>Tarea</label>
          <select id={taskId} value={task} onChange={(e) => setTask(e.target.value as TaskId)}>
            {TASKS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <p className="hint">{taskInfo.description}</p>
        </div>

        <div className="field">
          <label htmlFor={effortId}>Esfuerzo de razonamiento</label>
          <select id={effortId} value={effort} onChange={(e) => setEffort(e.target.value as EffortChoice)}>
            {effortOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="hint">
            Cada modelo acepta sus propios niveles. Si eliges uno que no acepta, usamos el más cercano y te avisamos.
          </p>
        </div>

        <ChoiceGroup<LengthChoice>
          legend="Longitud de la respuesta"
          name={`${uid}-length`}
          value={length}
          options={[
            ...PRESETS.map((p) => ({ value: p as LengthChoice, label: `${LENGTH_LABELS[p]} · ${formatInt(LENGTH_TOKENS[p])}` })),
            { value: 'manual', label: 'A mano' },
          ]}
          onChange={setLengthChoice}
        />
        {length === 'manual' && (
          <div className="field">
            <label htmlFor={manualId}>Tokens de respuesta</label>
            <input
              id={manualId}
              className="number-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_OUTPUT_TOKENS}
              value={manual}
              aria-invalid={manualInvalid}
              onChange={(e) => setManual(e.target.value)}
            />
            {manualInvalid && (
              <p className="notice notice-error" role="alert">
                Escribe un número entre 0 y {formatInt(MAX_OUTPUT_TOKENS)}.
              </p>
            )}
          </div>
        )}

        <ChoiceGroup
          legend="Modelo de OpenAI"
          name={`${uid}-openai`}
          value={openaiModel.id}
          options={OPENAI_MODELS.map((m) => ({ value: m.id, label: m.label }))}
          onChange={setOpenaiId}
        />
        <ChoiceGroup
          legend="Modelo de Claude"
          name={`${uid}-claude`}
          value={claudeModel.id}
          options={ANTHROPIC_MODELS.map((m) => ({ value: m.id, label: m.label }))}
          onChange={setClaudeId}
        />
      </div>

      <div className="scenario-cards">
        <ScenarioCard id="sc-openai" provider="OpenAI" model={openaiModel} result={openai} scale={scale} />
        <ScenarioCard id="sc-claude" provider="Claude" model={claudeModel} result={claude} scale={scale} />
      </div>
      <p className="hint">
        La línea bajo cada barra marca el rango entre el mínimo y el máximo. Son los bordes de lo plausible, no un intervalo de
        confianza: el razonamiento real varía mucho de un prompt a otro.
      </p>

      <h3 className="subtitle">Qué estamos suponiendo</h3>
      <AssumptionsTable rows={openai.assumptions.filter((a) => ['reasoning', 'multiplier', 'output', 'verbosity'].includes(a.id))} />
    </section>
  )
}
