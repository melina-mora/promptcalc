import { TOKENIZERS, modelsForTokenizer } from '../engine'
import type { CountState } from './useOpenAICount'
import { formatDecimal, formatInt } from './format'

interface Props {
  state: CountState
  onRetry: () => void
}

export function OpenAIResult({ state, onRetry }: Props) {
  const tokenizer = TOKENIZERS.o200k_base
  const models = modelsForTokenizer(tokenizer.id)
  const hasUnconfirmed = models.some((m) => !m.tokenizerConfirmed)
  const result = state.result
  const ratio = result && result.tokens > 0 ? result.chars / result.tokens : null

  return (
    <section className="panel result" aria-labelledby="openai-title">
      <header className="result-head">
        <h2 id="openai-title" className="panel-title">
          OpenAI
        </h2>
        <span className="badges">
          <span className="badge badge-exact" title="Se calcula con el tokenizador real del proveedor">
            Exacto
          </span>
          <span className="badge badge-official" title="Sale de una herramienta oficial de OpenAI">
            Oficial
          </span>
        </span>
      </header>

      <div className="big-number" aria-live="polite" aria-busy={state.status === 'loading'}>
        <span data-testid="openai-tokens" className="big-value">
          {result ? formatInt(result.tokens) : '…'}
        </span>
        <span className="big-label">tokens de entrada</span>
      </div>

      {state.status === 'loading' && !result && <p className="hint">Cargando el tokenizador…</p>}
      {state.status === 'error' && (
        <p className="notice notice-error" role="alert">
          No pudimos cargar el tokenizador. Revisa tu conexión e{' '}
          <button type="button" className="link-button" onClick={onRetry}>
            inténtalo de nuevo
          </button>
          .
        </p>
      )}
      {ratio !== null && (
        <p className="hint">Unos {formatDecimal(ratio)} caracteres por token en este texto.</p>
      )}

      <div className="chips" aria-label="Modelos que comparten este conteo">
        {models.map((m) => (
          <span key={m.id} className="chip">
            {m.family} {m.label}
          </span>
        ))}
      </div>
      <p className="hint">
        Estos modelos comparten tokenizador, así que el conteo de entrada es el mismo. Lo que cambia entre ellos es el precio y
        cuánto razonan, y eso llega en los próximos incrementos.
      </p>

      <details className="how">
        <summary>¿Cómo se calculó?</summary>
        <ul>
          <li>
            Usamos <strong>{tokenizer.label}</strong>, el tokenizador de la familia GPT-5 y anteriores, con la librería de código
            abierto {tokenizer.implementation}. Todo corre en tu navegador.
          </li>
          {hasUnconfirmed && (
            <li>
              Para GPT-6 no encontramos documentación pública que confirme qué tokenizador usa. Asumimos que sigue siendo{' '}
              {tokenizer.label}. Si OpenAI publica otro, lo actualizamos.
            </li>
          )}
          <li>
            Cuenta solo el texto de tu mensaje. Los roles, el mensaje de sistema y las herramientas de la API suman algunos tokens
            más.
          </li>
          <li>
            Fuente:{' '}
            <a href={tokenizer.sourceUrl} target="_blank" rel="noreferrer">
              tiktoken (OpenAI)
            </a>
            .
          </li>
        </ul>
      </details>
    </section>
  )
}
