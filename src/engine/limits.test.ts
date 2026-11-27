import { describe, expect, it } from 'vitest'
import { MAX_PROMPT_CHARS, limitPrompt } from './limits'

describe('limitPrompt', () => {
  it('deja intacto un texto que entra en el máximo', () => {
    const text = 'a'.repeat(MAX_PROMPT_CHARS)
    expect(limitPrompt(text)).toEqual({ text, truncated: false })
  })

  it('recorta al máximo y avisa', () => {
    const result = limitPrompt('a'.repeat(MAX_PROMPT_CHARS + 50))
    expect(result.truncated).toBe(true)
    expect(result.text).toHaveLength(MAX_PROMPT_CHARS)
  })

  it('no parte un emoji en el borde del recorte', () => {
    const text = 'a'.repeat(MAX_PROMPT_CHARS - 1) + '😀' + 'b'
    const result = limitPrompt(text)
    expect(result.truncated).toBe(true)
    expect(result.text).toHaveLength(MAX_PROMPT_CHARS - 1)
    expect(result.text.endsWith('a')).toBe(true)
  })

  it('acepta un máximo personalizado', () => {
    expect(limitPrompt('hola mundo', 4)).toEqual({ text: 'hola', truncated: true })
  })
})
