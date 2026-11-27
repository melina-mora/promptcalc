import { useCallback, useMemo, useState } from 'react'
import {
  compareWithEstimate,
  detectContentType,
  estimateClaudeTokens,
  limitPrompt,
  loadO200kCounter,
  preloadCrossCheck,
} from '../engine'
import { ClaudeResult } from './ClaudeResult'
import type { ContentChoice } from './ClaudeResult'
import { OpenAIResult } from './OpenAIResult'
import { PromptInput } from './PromptInput'
import { ScenarioPanel } from './ScenarioPanel'
import { TokenViewer } from './TokenViewer'
import { TokenBuddies } from './TokenBuddies'
import { useClaudeCrossCheck } from './useClaudeCrossCheck'
import { useOpenAICount } from './useOpenAICount'

export function App() {
  const [text, setText] = useState('')
  const [truncated, setTruncated] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [choice, setChoice] = useState<ContentChoice>('auto')
  const state = useOpenAICount(text, retryKey)
  const crossCheck = useClaudeCrossCheck(text, retryKey)

  const detected = useMemo(() => detectContentType(text), [text])
  const contentType = choice === 'auto' ? detected : choice
  const base = state.result
  const estimate = useMemo(
    () => (base ? estimateClaudeTokens(base.tokens, base.chars, contentType) : null),
    [base, contentType],
  )

  // Solo se compara cuando ambos conteos corresponden al texto actual.
  const comparison = useMemo(
    () =>
      estimate && state.status === 'ready' && crossCheck.status === 'ready'
        ? compareWithEstimate(crossCheck.result, estimate)
        : null,
    [estimate, state.status, crossCheck],
  )

  const handleChange = useCallback((raw: string) => {
    const limited = limitPrompt(raw)
    setText(limited.text)
    setTruncated(limited.truncated)
  }, [])

  // Empieza a descargar el tokenizador cuando la persona llega al cuadro de texto.
  const preload = useCallback(() => {
    loadO200kCounter().catch(() => {})
    preloadCrossCheck()
  }, [])

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Herramienta educativa y gratuita</p>
          <h1>Prompt Calculator</h1>
          <p className="lead">Descubre cuántos tokens gasta tu prompt y por qué importa.</p>
        </div>
        <TokenBuddies />
      </header>

      <main className="layout">
        <PromptInput value={text} truncated={truncated} onChange={handleChange} onFocus={preload} />

        <div className="results">
          <OpenAIResult state={state} onRetry={() => setRetryKey((k) => k + 1)} />
          <ClaudeResult
            estimate={estimate}
            openaiTokens={base ? base.tokens : null}
            detected={detected}
            choice={choice}
            onChoiceChange={setChoice}
            crossCheck={crossCheck}
            comparison={comparison}
            onRetry={() => setRetryKey((k) => k + 1)}
          />
        </div>

        <ScenarioPanel openaiTokens={base ? base.tokens : 0} claudeEstimate={estimate} />

        <TokenViewer text={text} retryKey={retryKey} />

        <section className="panel explainer">
          <details>
            <summary>¿Qué es un token?</summary>
            <p>
              Los modelos no leen letras ni palabras completas: leen trozos de texto llamados tokens. Una palabra corta y común suele
              ser un token. Una palabra larga o poco frecuente se parte en varios. Cada token cuenta para el costo, para la velocidad
              y para el límite de contexto del modelo.
            </p>
          </details>
        </section>
      </main>

      <footer className="footer">
        <p>
          Incremento 3 de 7. Los datos todavía no se actualizan solos: eso llega con el pipeline diario. OpenAI: <strong>o200k_base</strong>{' '}
          (Oficial, exacto). Claude: estimación a partir de mediciones públicas (Supuesto), contrastada con ctok (De terceros, no oficial). Razonamiento y respuesta: Supuesto, con mediciones públicas de terceros.
        </p>
      </footer>
    </div>
  )
}
