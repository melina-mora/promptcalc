import { MAX_VIEWER_PIECES, tokenizeOpenAI } from '../engine'
import type { TokenPiece } from '../engine'
import { formatInt } from './format'
import { useDebouncedCount } from './useDebouncedCount'

const EMPTY: TokenPiece[] = []

/** Muestra el salto de línea con una flecha para que se vea dónde empieza un token nuevo. */
function visible(text: string): string {
  return text.replace(/\n/g, '↵\n')
}

export function TokenViewer({ text, retryKey }: { text: string; retryKey: number }) {
  const state = useDebouncedCount(text, retryKey, tokenizeOpenAI, EMPTY)
  const pieces = state.result ?? EMPTY
  const shown = pieces.slice(0, MAX_VIEWER_PIECES)
  const hidden = pieces.length - shown.length

  return (
    <section className="panel viewer" aria-labelledby="viewer-title">
      <header className="result-head">
        <h2 id="viewer-title" className="panel-title">
          Mira tus tokens
        </h2>
        <span className="badges">
          <span className="badge badge-exact" title="Se calcula con el tokenizador real de OpenAI">
            Exacto
          </span>
          <span className="badge badge-official">Oficial</span>
        </span>
      </header>
      <p className="hint">
        Así corta tu prompt el tokenizador de OpenAI. Cada color es un token. Fíjate en las palabras largas, los números y los
        emojis: suelen partirse en varios.
      </p>

      {text === '' ? (
        <p className="viewer-empty">Escribe un prompt arriba y los tokens aparecen acá.</p>
      ) : state.status === 'error' && pieces.length === 0 ? (
        <p className="notice notice-error" role="alert">
          No pudimos cargar el tokenizador para mostrar los tokens.
        </p>
      ) : (
        <div className="viewer-text" data-testid="token-viewer" aria-busy={state.status === 'loading'}>
          {shown.map((p, i) => (
            <span key={i} className={`tok tok-${i % 4}`} title={p.tokens === 1 ? '1 token' : `${p.tokens} tokens`}>
              {visible(p.text)}
            </span>
          ))}
        </div>
      )}
      {hidden > 0 && <p className="hint">Mostramos los primeros {formatInt(MAX_VIEWER_PIECES)} tokens. Quedan {formatInt(hidden)} más.</p>}
      <p className="hint">
        Claude no tiene visor: Anthropic no publica su tokenizador, así que no podemos mostrar cómo corta el texto. Solo podemos
        estimar cuántos tokens da.
      </p>
    </section>
  )
}
