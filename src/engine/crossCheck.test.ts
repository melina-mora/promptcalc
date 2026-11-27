import { describe, expect, it } from 'vitest'
import { compareWithEstimate, countClaudeCrossCheck, emptyCrossCheck } from './crossCheck'
import { estimateClaudeTokens } from './claude'
import type { TokenEstimate } from './types'

describe('countClaudeCrossCheck', () => {
  it('cuenta cero tokens para un texto vacío', async () => {
    expect(await countClaudeCrossCheck('')).toMatchObject({ tokens: 0, chars: 0 })
  })

  it('reproduce los conteos de ctok 1.4.0 (familia v4.8, sin el envoltorio de 6 tokens)', async () => {
    // Valores obtenidos de la librería original: token_count(texto, "4.8") - 6.
    const cases: Array<[string, number]> = [
      ['hello world', 3],
      ['Resume el siguiente artículo en tres puntos clave y explica cada uno con un ejemplo cotidiano. Mantén un tono cercano y evita tecnicismos.', 59],
      ['Summarize the following article in three key points and explain each with an example.', 19],
      ['def f(x):\n    return x ** 2\n\n', 13],
      ['日本語のテキストです。', 9],
      ['hola\n\n\n', 2],
    ]
    for (const [text, expected] of cases) {
      expect((await countClaudeCrossCheck(text)).tokens, JSON.stringify(text)).toBe(expected)
    }
  })

  it('lo marca como reconstrucción de terceros y no como dato oficial', async () => {
    const result = await countClaudeCrossCheck('hola')
    expect(result).toMatchObject({ method: 'reconstruido', source: 'tercero' })
    expect(result.chars).toBe(4)
  })

  it('es determinístico: el mismo texto da el mismo conteo', async () => {
    const text = 'Explica qué es un token, con un ejemplo en español y otro en inglés.'
    const [a, b] = await Promise.all([countClaudeCrossCheck(text), countClaudeCrossCheck(text)])
    expect(a.tokens).toBe(b.tokens)
  })
})

describe('compareWithEstimate', () => {
  const estimate = { min: 40, typical: 50, max: 60 } as TokenEstimate
  const check = (tokens: number) => ({ ...emptyCrossCheck(), tokens })

  it('está dentro cuando cae entre el mínimo y el máximo, bordes incluidos', () => {
    expect(compareWithEstimate(check(40), estimate).verdict).toBe('dentro')
    expect(compareWithEstimate(check(60), estimate).verdict).toBe('dentro')
    expect(compareWithEstimate(check(50), estimate)).toMatchObject({ verdict: 'dentro', difference: 0, differencePct: 0 })
  })

  it('queda por debajo si ctok cuenta menos que el mínimo: la estimación se pasa', () => {
    const c = compareWithEstimate(check(39), estimate)
    expect(c.verdict).toBe('por-debajo')
    expect(c.difference).toBe(11)
    expect(c.differencePct).toBeCloseTo((11 / 39) * 100)
  })

  it('queda por encima si ctok cuenta más que el máximo: la estimación se queda corta', () => {
    const c = compareWithEstimate(check(80), estimate)
    expect(c.verdict).toBe('por-encima')
    expect(c.difference).toBe(-30)
  })

  it('no divide por cero cuando ctok cuenta cero', () => {
    const empty = estimateClaudeTokens(0, 0, 'prosa-es')
    expect(compareWithEstimate(check(0), empty)).toMatchObject({ verdict: 'dentro', differencePct: null })
  })
})
