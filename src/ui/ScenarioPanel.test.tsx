import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ScenarioPanel } from './ScenarioPanel'
import type { TokenEstimate } from '../engine'
import { CLAUDE_RATIOS, estimateClaudeTokens } from '../engine'

const claude: TokenEstimate = estimateClaudeTokens(1000, 4000, 'prosa-en')
const num = (id: string) => Number(screen.getByTestId(id).textContent?.replace(/\./g, '') ?? NaN)

function setup(openaiTokens = 1000, estimate: TokenEstimate | null = claude) {
  const user = userEvent.setup()
  render(<ScenarioPanel openaiTokens={openaiTokens} claudeEstimate={estimate} />)
  return user
}

describe('ScenarioPanel', () => {
  it('arranca con Sol y Sonnet, tarea resumir, respuesta media y esfuerzo por defecto', () => {
    setup()
    expect(screen.getByRole('radio', { name: 'Sol' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Sonnet 5.5' })).toBeChecked()
    expect(screen.getByLabelText('Tarea')).toHaveValue('resumir')
    expect(screen.getByRole('radio', { name: /Media/ })).toBeChecked()
    expect(screen.getByTestId('sc-openai-effort')).toHaveTextContent('Medio')
    // Sonnet 5.5 usa "alto" cuando no se indica nada.
    expect(screen.getByTestId('sc-claude-effort')).toHaveTextContent('Alto')
  })

  it('suma entrada, razonamiento y respuesta en el total típico', () => {
    setup()
    for (const id of ['sc-openai', 'sc-claude']) {
      const total = num(`${id}-total-typical`)
      const parts = num(`${id}-input-typical`) + num(`${id}-reasoning-typical`) + num(`${id}-output-typical`)
      expect(total).toBe(parts)
      expect(num(`${id}-total`)).toBe(total)
      expect(num(`${id}-total-min`)).toBeLessThanOrEqual(total)
      expect(num(`${id}-total-max`)).toBeGreaterThanOrEqual(total)
    }
  })

  it('OpenAI usa el conteo exacto y Claude el rango estimado', () => {
    setup()
    expect(num('sc-openai-input-min')).toBe(1000)
    expect(num('sc-openai-input-max')).toBe(1000)
    expect(num('sc-claude-input-min')).toBe(Math.round(1000 * CLAUDE_RATIOS['prosa-en'].min))
    expect(num('sc-claude-input-max')).toBe(Math.round(1000 * CLAUDE_RATIOS['prosa-en'].max))
  })

  it('subir el esfuerzo aumenta el total de OpenAI', async () => {
    const user = setup()
    await user.selectOptions(screen.getByLabelText('Esfuerzo de razonamiento'), 'low')
    const low = num('sc-openai-total')
    await user.selectOptions(screen.getByLabelText('Esfuerzo de razonamiento'), 'max')
    const max = num('sc-openai-total')
    expect(max).toBeGreaterThan(low)
    expect(screen.getByTestId('sc-openai-effort')).toHaveTextContent('Máximo')
  })

  it('avisa cuando un modelo no acepta el nivel elegido', async () => {
    const user = setup()
    await user.selectOptions(screen.getByLabelText('Esfuerzo de razonamiento'), 'none')
    // Sol y Sonnet no aceptan "sin razonamiento".
    expect(screen.getAllByRole('status')).toHaveLength(2)
    expect(screen.getByTestId('sc-openai-effort')).toHaveTextContent('Bajo')
    await user.click(screen.getByRole('radio', { name: 'Luna' }))
    expect(screen.getByTestId('sc-openai-effort')).toHaveTextContent('Sin razonamiento')
    expect(num('sc-openai-reasoning-typical')).toBe(0)
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('elegir otra tarea sugiere otra longitud, pero se puede fijar a mano', async () => {
    const user = setup()
    await user.selectOptions(screen.getByLabelText('Tarea'), 'clasificar')
    expect(screen.getByRole('radio', { name: /Corta/ })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: /Larga/ }))
    await user.selectOptions(screen.getByLabelText('Tarea'), 'resumir')
    // La elección explícita se mantiene aunque cambie la tarea.
    expect(screen.getByRole('radio', { name: /Larga/ })).toBeChecked()
  })

  it('acepta una longitud manual y rechaza valores fuera de rango', async () => {
    const user = setup()
    await user.click(screen.getByRole('radio', { name: 'A mano' }))
    const input = screen.getByLabelText('Tokens de respuesta')
    await user.clear(input)
    await user.type(input, '800')
    expect(num('sc-openai-output-typical')).toBeGreaterThan(0)
    await user.clear(input)
    await user.type(input, '999999')
    expect(screen.getByRole('alert')).toHaveTextContent('entre 0 y 128.000')
  })

  it('declara el origen de cada supuesto', () => {
    setup()
    // Una tabla compartida y una por modelo: la compartida es la que trae el razonamiento.
    const tables = screen.getAllByTestId('assumptions')
    expect(tables).toHaveLength(3)
    const shared = within(tables.find((t) => within(t).queryByText('Razonamiento base de la tarea')) as HTMLElement)
    // Excluye el encabezado de columna, que también se llama «Supuesto».
    expect(shared.getAllByText('Supuesto').filter((el) => el.tagName === 'SPAN')).toHaveLength(4)
    // La de OpenAI marca el conteo de entrada como oficial.
    const perModel = within(tables.find((t) => within(t).queryByText('Tokens de entrada')) as HTMLElement)
    expect(perModel.getByText('Oficial')).toBeInTheDocument()
  })

  it('con el cuadro vacío igual muestra el costo de razonar y responder', () => {
    setup(0, null)
    expect(num('sc-openai-input-typical')).toBe(0)
    expect(num('sc-openai-total')).toBeGreaterThan(0)
  })
})
