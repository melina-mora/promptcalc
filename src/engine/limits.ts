/** Largo máximo del prompt que acepta la calculadora, en caracteres. */
export const MAX_PROMPT_CHARS = 10_000

export interface LimitedPrompt {
  text: string
  /** true si el texto original superaba el máximo y se recortó. */
  truncated: boolean
}

/**
 * Recorta el prompt al máximo permitido sin partir un par sustituto UTF-16
 * (emojis y otros caracteres fuera del plano básico).
 */
export function limitPrompt(raw: string, max: number = MAX_PROMPT_CHARS): LimitedPrompt {
  if (raw.length <= max) return { text: raw, truncated: false }
  let end = max
  const last = raw.charCodeAt(end - 1)
  const isHighSurrogate = last >= 0xd800 && last <= 0xdbff
  if (isHighSurrogate) end -= 1
  return { text: raw.slice(0, end), truncated: true }
}
