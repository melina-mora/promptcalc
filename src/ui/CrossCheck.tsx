import { CROSS_CHECK_SOURCES, CROSS_CHECK_TOKENIZER } from '../engine'
import type { CrossCheckComparison, CrossCheckVerdict } from '../engine'
import { formatDecimal, formatInt } from './format'
import type { CrossCheckState } from './useClaudeCrossCheck'

interface Props {
  state: CrossCheckState
  comparison: CrossCheckComparison | null
  onRetry: () => void
}

const VERDICT_TEXT: Record<CrossCheckVerdict, string> = {
  dentro: 'Cae dentro del rango estimado.',
  'por-debajo': 'Cae por debajo del rango: para este texto la estimación se pasa.',
  'por-encima': 'Cae por encima del rango: para este texto la estimación se queda corta.',
}

/** Compara el valor típico con el de ctok en palabras: "la estimación es 3,2% mayor", etc. */
function differenceText(c: CrossCheckComparison): string | null {
  if (c.differencePct === null || c.difference === 0) return null
  const pct = formatDecimal(Math.abs(c.differencePct))
  return c.difference > 0
    ? `El valor típico estimado es ${pct}% mayor que el de ctok.`
    : `El valor típico estimado es ${pct}% menor que el de ctok.`
}

export function CrossCheck({ state, comparison, onRetry }: Props) {
  const result = state.result
  const ready = state.status === 'ready' && result !== null
  const diff = comparison ? differenceText(comparison) : null

  return (
    <div className="crosscheck" data-testid="claude-crosscheck" aria-live="polite">
      <div className="crosscheck-head">
        <h3 className="crosscheck-title">Control cruzado</h3>
        <span className="badges">
          <span className="badge badge-third" title="Lo hizo una persona ajena a Anthropic">
            De terceros
          </span>
          <span className="badge badge-assumption" title="Anthropic no lo respalda ni lo publica">
            No oficial
          </span>
        </span>
      </div>

      {state.status === 'error' ? (
        <p className="notice notice-error" role="alert">
          No pudimos cargar el control cruzado. Revisa tu conexión e{' '}
          <button type="button" className="link-button" onClick={onRetry}>
            inténtalo de nuevo
          </button>
          .
        </p>
      ) : ready ? (
        <>
          <p className="crosscheck-value">
            <span data-testid="claude-crosscheck-tokens" className="crosscheck-number">
              {formatInt(result.tokens)}
            </span>{' '}
            tokens según ctok
          </p>
          {comparison && result.tokens > 0 && (
            <p className="crosscheck-verdict" data-testid="claude-crosscheck-verdict" data-verdict={comparison.verdict}>
              <strong>{VERDICT_TEXT[comparison.verdict]}</strong> {diff}
            </p>
          )}
        </>
      ) : (
        <p className="hint" aria-busy="true">
          Calculando el control cruzado…
        </p>
      )}

      <p className="hint">
        ctok reconstruye el conteo de Claude sin usar la API. Sirve para contrastar el rango, no lo reemplaza.
      </p>

      <details className="how">
        <summary>Qué tan confiable es</summary>
        <ul>
          <li>
            Lo escribió Sander Land (licencia MIT) y su autor lo contrastó con respuestas reales de la API de Anthropic: en Claude 4.7
            acertó el conteo exacto en 962.054 de 962.054 textos de prueba.
          </li>
          <li>
            Para Sonnet 5 y posteriores usa la familia v4.8. Haiku y Opus 5.5 no están documentados aparte, así que asumimos esa misma
            familia. Su autor avisa dos diferencias conocidas: Opus 5.5 cuenta 2 tokens más y Opus 5 no cuenta los espacios finales.
            Nosotros no las corregimos.
          </li>
          <li>
            Como Anthropic no publica su tokenizador, no hay forma de comprobarlo sin la API. Por eso es un control cruzado y el rango
            sigue siendo el resultado principal.
          </li>
          <li>
            Aquí lo usamos como {CROSS_CHECK_TOKENIZER}, adaptado a TypeScript y verificado contra la librería original con unos
            690.000 textos de prueba. Fuentes:{' '}
            {CROSS_CHECK_SOURCES.map((s, i) => (
              <span key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
                {i < CROSS_CHECK_SOURCES.length - 1 ? ', ' : '.'}
              </span>
            ))}
          </li>
        </ul>
      </details>
    </div>
  )
}
