import { describe, expect, it } from 'vitest'
import { countOpenAITokens } from './openai'

describe('countOpenAITokens (o200k_base)', () => {
  it('cuenta 0 tokens para un texto vacío', async () => {
    const result = await countOpenAITokens('')
    expect(result.tokens).toBe(0)
    expect(result.chars).toBe(0)
  })

  it('coincide con valores conocidos de o200k_base', async () => {
    expect((await countOpenAITokens('hello world')).tokens).toBe(2)
    expect((await countOpenAITokens('Hello, world!')).tokens).toBe(4)
  })

  it('es exacto y oficial, y registra el tokenizador usado', async () => {
    const result = await countOpenAITokens('Hola')
    expect(result).toMatchObject({ method: 'exacto', source: 'oficial', tokenizer: 'o200k_base' })
  })

  it('es determinístico: misma entrada, mismo resultado', async () => {
    const text = '¿Cuántos tokens consume este prompt en español?'
    const a = await countOpenAITokens(text)
    const b = await countOpenAITokens(text)
    expect(a).toEqual(b)
    expect(a.tokens).toBe(10)
  })

  it('trata los tokens especiales escritos por el usuario como texto común', async () => {
    const result = await countOpenAITokens('<|endoftext|>')
    expect(result.tokens).toBeGreaterThan(1)
  })

  it('procesa el máximo de 10.000 caracteres en tiempo razonable', async () => {
    const text = 'Escribe un resumen claro de este documento. '.repeat(250).slice(0, 10_000)
    const start = performance.now()
    const result = await countOpenAITokens(text)
    expect(result.tokens).toBeGreaterThan(1000)
    expect(performance.now() - start).toBeLessThan(2000)
  })
})
