import { describe, expect, it } from 'vitest'
import {
  CLAUDE_EFFORTS,
  EFFORT_ORDER,
  LENGTH_TOKENS,
  MODELS,
  REASONING_MULTIPLIER,
  TASKS,
  VERBOSITY_MULTIPLIER,
  clampEffort,
  computeScenario,
  modelById,
  outputBaseTokens,
  resolveEffort,
} from './index'
import type { EffortLevel, Range } from './index'

const exact = (n: number): Range => ({ min: n, typical: n, max: n })

describe('catálogo de esfuerzo', () => {
  it('cada modelo tiene su nivel por defecto dentro de los que acepta', () => {
    for (const m of MODELS) expect(m.effort.efforts).toContain(m.effort.defaultEffort)
  })

  it('los valores por defecto de Claude coinciden con la documentación', () => {
    expect(modelById('claude-haiku-5-5').effort.defaultEffort).toBe('medium')
    expect(modelById('claude-sonnet-5-5').effort.defaultEffort).toBe('high')
    expect(modelById('claude-opus-5-5').effort.defaultEffort).toBe('medium')
    expect(modelById('claude-opus-5-5').effort.efforts).toEqual(CLAUDE_EFFORTS)
  })

  it('solo Luna acepta "sin razonamiento"', () => {
    const withNone = MODELS.filter((m) => m.effort.efforts.includes('none')).map((m) => m.id)
    expect(withNone).toEqual(['gpt-6-luna'])
  })
})

describe('tablas de multiplicadores', () => {
  it('cada nivel tiene min <= típico <= max', () => {
    for (const table of [REASONING_MULTIPLIER, VERBOSITY_MULTIPLIER]) {
      for (const level of EFFORT_ORDER) {
        const r = table[level]
        expect(r.min).toBeLessThanOrEqual(r.typical)
        expect(r.typical).toBeLessThanOrEqual(r.max)
      }
    }
    for (const t of TASKS) {
      expect(t.reasoningAtMedium.min).toBeLessThanOrEqual(t.reasoningAtMedium.typical)
      expect(t.reasoningAtMedium.typical).toBeLessThanOrEqual(t.reasoningAtMedium.max)
    }
  })

  it('el razonamiento típico crece con el esfuerzo', () => {
    const typical = EFFORT_ORDER.map((l) => REASONING_MULTIPLIER[l].typical)
    expect([...typical].sort((a, b) => a - b)).toEqual(typical)
  })

  it('el nivel medio es la referencia (multiplica por 1)', () => {
    expect(REASONING_MULTIPLIER.medium).toEqual({ min: 1, typical: 1, max: 1 })
  })
})

describe('clampEffort y resolveEffort', () => {
  it('mantiene el nivel si el modelo lo acepta', () => {
    expect(clampEffort('high', CLAUDE_EFFORTS)).toBe('high')
  })

  it('sube "none" a "low" cuando el modelo no lo acepta', () => {
    expect(clampEffort('none', CLAUDE_EFFORTS)).toBe('low')
  })

  it('"default" resuelve el nivel propio de cada modelo', () => {
    expect(resolveEffort(modelById('claude-sonnet-5-5'), 'default')).toEqual({ effort: 'high', adjusted: false })
    expect(resolveEffort(modelById('gpt-6-luna'), 'default')).toEqual({ effort: 'medium', adjusted: false })
  })

  it('avisa cuando reemplaza un nivel no soportado', () => {
    expect(resolveEffort(modelById('gpt-6-astra'), 'none')).toEqual({ effort: 'low', adjusted: true })
  })
})

describe('outputBaseTokens', () => {
  it('usa los presets', () => {
    expect(outputBaseTokens({ kind: 'preset', preset: 'corta' })).toBe(150)
    expect(outputBaseTokens({ kind: 'preset', preset: 'media' })).toBe(500)
    expect(outputBaseTokens({ kind: 'preset', preset: 'larga' })).toBe(1500)
    expect(LENGTH_TOKENS.larga).toBe(1500)
  })

  it('acepta un valor manual y lo acota', () => {
    expect(outputBaseTokens({ kind: 'manual', tokens: 321.4 })).toBe(321)
    expect(outputBaseTokens({ kind: 'manual', tokens: -5 })).toBe(0)
    expect(outputBaseTokens({ kind: 'manual', tokens: Number.NaN })).toBe(0)
    expect(outputBaseTokens({ kind: 'manual', tokens: 10_000_000 })).toBe(128_000)
  })
})

describe('computeScenario', () => {
  const base = {
    model: modelById('gpt-6-astra'),
    input: exact(1000),
    task: 'codigo' as const,
    output: { kind: 'preset', preset: 'larga' } as const,
  }

  it('suma entrada + razonamiento + salida en cada escenario', () => {
    const r = computeScenario({ ...base, effort: 'medium' })
    for (const s of [r.min, r.typical, r.max]) expect(s.total).toBe(s.input + s.reasoning + s.output)
  })

  it('en esfuerzo medio, el típico usa la base de la tarea tal cual', () => {
    const r = computeScenario({ ...base, effort: 'medium' })
    expect(r.typical).toEqual({ input: 1000, reasoning: 2000, output: 1500, total: 4500 })
    expect(r.min.reasoning).toBe(1000)
    expect(r.max.reasoning).toBe(4000)
  })

  it('mínimo <= típico <= máximo en el total para todo esfuerzo y tarea', () => {
    for (const task of TASKS) {
      for (const effort of EFFORT_ORDER) {
        const r = computeScenario({ ...base, model: modelById('gpt-6-luna'), task: task.id, effort })
        expect(r.min.total).toBeLessThanOrEqual(r.typical.total)
        expect(r.typical.total).toBeLessThanOrEqual(r.max.total)
      }
    }
  })

  it('"sin razonamiento" en Luna no suma razonamiento', () => {
    const r = computeScenario({ ...base, model: modelById('gpt-6-luna'), effort: 'none' })
    expect(r.effort).toBe('none')
    expect(r.min.reasoning + r.typical.reasoning + r.max.reasoning).toBe(0)
    expect(r.typical.total).toBe(1000 + 1500)
  })

  it('más esfuerzo nunca baja el total típico', () => {
    const levels: EffortLevel[] = ['low', 'medium', 'high', 'xhigh', 'max']
    const totals = levels.map((effort) => computeScenario({ ...base, effort }).typical.total)
    expect([...totals].sort((a, b) => a - b)).toEqual(totals)
  })

  it('propaga el rango de entrada de Claude a los tres escenarios', () => {
    const r = computeScenario({
      ...base,
      model: modelById('claude-opus-5-5'),
      input: { min: 800, typical: 1000, max: 1300 },
      effort: 'default',
    })
    expect([r.min.input, r.typical.input, r.max.input]).toEqual([800, 1000, 1300])
    expect(r.effort).toBe('medium')
  })

  it('usa el esfuerzo por defecto propio de cada modelo', () => {
    const sonnet = computeScenario({ ...base, model: modelById('claude-sonnet-5-5'), effort: 'default' })
    const opus = computeScenario({ ...base, model: modelById('claude-opus-5-5'), effort: 'default' })
    expect(sonnet.effort).toBe('high')
    expect(opus.effort).toBe('medium')
    expect(sonnet.typical.reasoning).toBeGreaterThan(opus.typical.reasoning)
  })

  it('marca el ajuste cuando el nivel pedido no existe en el modelo', () => {
    const r = computeScenario({ ...base, model: modelById('claude-haiku-5-5'), effort: 'none' })
    expect(r.effort).toBe('low')
    expect(r.effortAdjusted).toBe(true)
    expect(r.assumptions.find((a) => a.id === 'effort')?.value).toContain('no acepta')
  })

  it('es determinista', () => {
    const a = computeScenario({ ...base, effort: 'high' })
    const b = computeScenario({ ...base, effort: 'high' })
    expect(a).toEqual(b)
  })

  it('cada fila de supuestos declara su origen y, si es supuesto, trae una explicación', () => {
    const r = computeScenario({ ...base, effort: 'high' })
    expect(r.assumptions.map((a) => a.id)).toEqual(['input', 'effort', 'reasoning', 'multiplier', 'output', 'verbosity'])
    for (const row of r.assumptions) {
      expect(['oficial', 'medido', 'supuesto', 'tercero']).toContain(row.source)
      expect(row.basis.length).toBeGreaterThan(10)
    }
    expect(r.assumptions.find((a) => a.id === 'reasoning')?.source).toBe('supuesto')
    expect(r.assumptions.find((a) => a.id === 'input')?.source).toBe('oficial')
  })

  it('los supuestos compartidos no dependen del esfuerzo elegido', () => {
    const shared = (effort: EffortLevel) =>
      computeScenario({ ...base, effort })
        .assumptions.filter((a) => ['reasoning', 'multiplier', 'verbosity'].includes(a.id))
        .map((a) => a.value)
    expect(shared('none')).toEqual(shared('max'))
  })

  it('con salida manual de cero, solo quedan entrada y razonamiento', () => {
    const r = computeScenario({ ...base, effort: 'low', output: { kind: 'manual', tokens: 0 } })
    expect(r.typical.output).toBe(0)
    expect(r.typical.total).toBe(r.typical.input + r.typical.reasoning)
  })
})
