import { useId } from 'react'
import { MAX_PROMPT_CHARS } from '../engine'
import { formatInt } from './format'

interface Props {
  value: string
  truncated: boolean
  onChange: (raw: string) => void
  onFocus?: () => void
}

export function PromptInput({ value, truncated, onChange, onFocus }: Props) {
  const id = useId()
  const remaining = MAX_PROMPT_CHARS - value.length
  const nearLimit = remaining <= 500

  return (
    <section className="panel" aria-labelledby={`${id}-label`}>
      <label id={`${id}-label`} htmlFor={id} className="panel-title">
        Tu prompt
      </label>
      <p className="hint">Pega o escribe el texto que le enviarías al modelo. Se cuenta en tu navegador y no se envía a ningún servidor.</p>
      <textarea
        id={id}
        className="prompt"
        value={value}
        rows={10}
        spellCheck={false}
        placeholder="Por ejemplo: Resume este artículo en tres puntos y explica cada uno con un ejemplo."
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        aria-describedby={`${id}-count`}
      />
      <div className="counter-row">
        <span id={`${id}-count`} className={nearLimit ? 'counter near-limit' : 'counter'}>
          {formatInt(value.length)} / {formatInt(MAX_PROMPT_CHARS)} caracteres
        </span>
        {value.length > 0 && (
          <button type="button" className="link-button" onClick={() => onChange('')}>
            Borrar texto
          </button>
        )}
      </div>
      {truncated && (
        <p className="notice" role="status">
          Tu texto superaba los {formatInt(MAX_PROMPT_CHARS)} caracteres, así que lo recortamos.
        </p>
      )}
    </section>
  )
}
