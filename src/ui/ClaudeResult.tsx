import { useId } from 'react'
import { CLAUDE_TOKENIZER_ID, CONTENT_TYPES, CONTENT_TYPE_LABELS, TOKENIZERS, modelsForTokenizer } from '../engine'
import type { ContentType, CrossCheckComparison, TokenEstimate } from '../engine'
import { CrossCheck } from './CrossCheck'
import { formatDecimal, formatInt, formatRatio } from './format'
import type { CrossCheckState } from './useClaudeCrossCheck'

export type ContentChoice = ContentType | 'auto'

interface Props {
  estimate: TokenEstimate | null
  openaiTokens: number | null
  detected: ContentType
  choice: ContentChoice
  onChoiceChange: (choice: ContentChoice) => void
  crossCheck: CrossCheckState
  comparison: CrossCheckComparison | null
  onRetry: () => void
}

function RangeBars({ estimate, openaiTokens, ctok }: { estimate: TokenEstimate; openaiTokens: number; ctok: number | null }) {
  // Un 6% de aire a la derecha para que los marcadores no se salgan de la barra.
  const scale = Math.max(estimate.max, openaiTokens, ctok ?? 0, 1) * 1.06
  const pct = (n: number) => `${(n / scale) * 100}%`
  return (
    <div className="bars" aria-hidden="true">
      <div className="bar-row">
        <span className="bar-name">OpenAI</span>
        <span className="bar-track">
          <span className="bar-fill bar-openai" style={{ width: pct(openaiTokens) }} />
        </span>
      </div>
      <div className="bar-row">
        <span className="bar-name">Claude</span>
        <span className="bar-track">
          <span
            className="bar-fill bar-claude"
            style={{ left: pct(estimate.min), width: `calc(${pct(estimate.max)} - ${pct(estimate.min)})` }}
          />
          <span className="bar-mark" style={{ left: pct(estimate.typical) }} />
          {ctok !== null && <span className="bar-ctok" style={{ left: pct(ctok) }} />}
        </span>
      </div>
      <div className="bar-legend">
        <span>
          <i className="legend-mark legend-typical" /> típico estimado
        </span>
        {ctok !== null && (
          <span>
            <i className="legend-mark legend-ctok" /> ctok
          </span>
        )}
      </div>
    </div>
  )
}

export function ClaudeResult({ estimate, openaiTokens, detected, choice, onChoiceChange, crossCheck, comparison, onRetry }: Props) {
  const selectId = useId()
  const tokenizer = TOKENIZERS[CLAUDE_TOKENIZER_ID]
  const models = modelsForTokenizer(CLAUDE_TOKENIZER_ID)
  const shownType = choice === 'auto' ? detected : choice
  const ratio = estimate?.ratio
  const times = estimate && openaiTokens ? estimate.typical / openaiTokens : null
  const sources = [{ label: tokenizer.sourceLabel, url: tokenizer.sourceUrl }, ...(ratio?.sources ?? [])]
  const ctokTokens = comparison && crossCheck.result ? crossCheck.result.tokens : null

  return (
    <section className="panel result" aria-labelledby="claude-title">
      <header className="result-head">
        <h2 id="claude-title" className="panel-title">
          Claude
        </h2>
        <span className="badges">
          <span className="badge badge-estimated" title="Anthropic no publica su tokenizador, así que el número es una aproximación">
            Estimado
          </span>
          <span className="badge badge-assumption" title="Sale de mediciones públicas de terceros, no de una fuente oficial">
            Supuesto
          </span>
        </span>
      </header>

      <div className="big-number" aria-live="polite">
        <span className="approx" aria-hidden="true">
          ≈
        </span>
        <span data-testid="claude-tokens" className="big-value big-value-claude">
          {estimate ? formatInt(estimate.typical) : '…'}
        </span>
        <span className="big-label">tokens de entrada</span>
      </div>
      {estimate && estimate.typical > 0 && (
        <p className="range-text" data-testid="claude-range">
          Rango probable: entre <strong>{formatInt(estimate.min)}</strong> y <strong>{formatInt(estimate.max)}</strong>
        </p>
      )}
      {estimate && openaiTokens !== null && estimate.typical > 0 && (
        <RangeBars estimate={estimate} openaiTokens={openaiTokens} ctok={ctokTokens} />
      )}
      {times !== null && (
        <p className="hint">Para este texto, Claude usaría unas {formatDecimal(times)} veces los tokens de OpenAI.</p>
      )}

      <div className="field">
        <label htmlFor={selectId}>Tipo de contenido</label>
        <select id={selectId} value={choice} onChange={(e) => onChoiceChange(e.target.value as ContentChoice)}>
          <option value="auto">Automático (detectado: {CONTENT_TYPE_LABELS[detected]})</option>
          {CONTENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {CONTENT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        <p className="hint">El rango cambia según el tipo de contenido. Si la detección no acierta, elígelo a mano.</p>
      </div>

      <CrossCheck state={crossCheck} comparison={comparison} onRetry={onRetry} />

      <div className="chips" aria-label="Modelos que comparten esta estimación">
        {models.map((m) => (
          <span key={m.id} className="chip">
            {m.family} {m.label}
          </span>
        ))}
      </div>

      <details className="how">
        <summary>¿Cómo se calculó?</summary>
        <ul>
          <li>
            Anthropic no publica el tokenizador de sus modelos nuevos. Por eso partimos del conteo exacto de{' '}
            <strong>o200k_base</strong> y lo multiplicamos por una razón según el tipo de contenido.
          </li>
          {ratio && (
            <li>
              Para <strong>{CONTENT_TYPE_LABELS[shownType].toLowerCase()}</strong> usamos razones de {formatRatio(ratio.min)} (mínimo),{' '}
              {formatRatio(ratio.typical)} (típico) y {formatRatio(ratio.max)} (máximo). Respaldo de la razón:{' '}
              <strong>{ratio.confidence}</strong>. {ratio.basis}
            </li>
          )}
          <li>
            Según Anthropic, los modelos desde Claude 4.7 en adelante comparten un tokenizador nuevo que genera cerca de un 30% más de
            tokens que el anterior. Asumimos que Haiku, Sonnet y Opus 5.5 lo usan.
          </li>
          <li>
            Cuenta solo el texto de tu mensaje. La API suma unos 7 tokens fijos de envoltorio por mensaje, y más si hay mensaje de
            sistema o herramientas.
          </li>
          <li>
            Fuentes:{' '}
            {sources.map((s, i) => (
              <span key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
                {i < sources.length - 1 ? ', ' : '.'}
              </span>
            ))}
          </li>
        </ul>
      </details>
    </section>
  )
}
