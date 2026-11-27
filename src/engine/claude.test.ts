import { describe, expect, it } from 'vitest'
import { CLAUDE_RATIOS, estimateClaudeTokens } from './claude'
import { CONTENT_TYPES } from './contentType'

describe('CLAUDE_RATIOS', () => {
  it.each(CONTENT_TYPES)('%s: mínimo <= típico <= máximo y todos mayores que 1', (type) => {
    const r = CLAUDE_RATIOS[type]
    expect(r.min).toBeLessThanOrEqual(r.typical)
    expect(r.typical).toBeLessThanOrEqual(r.max)
    expect(r.min).toBeGreaterThan(1)
  })

  it.each(CONTENT_TYPES)('%s: cita al menos una fuente con enlace https', (type) => {
    const { sources, basis } = CLAUDE_RATIOS[type]
    expect(basis.length).toBeGreaterThan(20)
    expect(sources.length).toBeGreaterThan(0)
    for (const s of sources) expect(s.url).toMatch(/^https:\/\//)
  })
})

describe('estimateClaudeTokens', () => {
  it('aplica la razón del tipo de contenido y redondea', () => {
    const e = estimateClaudeTokens(100, 450, 'prosa-en')
    expect(e).toMatchObject({ min: 136, typical: 140, max: 161, chars: 450, contentType: 'prosa-en' })
  })

  it('marca el resultado como estimado y supuesto', () => {
    const e = estimateClaudeTokens(50, 200, 'codigo')
    expect(e.method).toBe('estimado')
    expect(e.source).toBe('supuesto')
  })

  it('devuelve ceros para un texto vacío', () => {
    expect(estimateClaudeTokens(0, 0, 'prosa-es')).toMatchObject({ min: 0, typical: 0, max: 0 })
  })

  it('es determinístico', () => {
    expect(estimateClaudeTokens(321, 1500, 'datos')).toEqual(estimateClaudeTokens(321, 1500, 'datos'))
  })

  it('en código estima más tokens que en prosa en inglés para el mismo conteo base', () => {
    expect(estimateClaudeTokens(100, 400, 'codigo').typical).toBeGreaterThan(estimateClaudeTokens(100, 400, 'prosa-en').typical)
  })
})
