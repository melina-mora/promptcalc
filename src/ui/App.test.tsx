import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

const textbox = () => screen.getByRole('textbox', { name: 'Tu prompt' })
const num = (testId: string) => Number(screen.getByTestId(testId).textContent?.replace(/\./g, '') ?? NaN)

describe('App', () => {
  it('muestra 0 tokens y el contador vacío al empezar', () => {
    render(<App />)
    expect(screen.getByTestId('openai-tokens')).toHaveTextContent('0')
    expect(screen.getByTestId('claude-tokens')).toHaveTextContent('0')
    expect(screen.getByText('0 / 10.000 caracteres')).toBeInTheDocument()
  })

  it('cuenta los tokens exactos de OpenAI mientras se escribe', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'hello world')
    await waitFor(() => expect(screen.getByTestId('openai-tokens')).toHaveTextContent('2'))
    expect(screen.getByText('11 / 10.000 caracteres')).toBeInTheDocument()
    const openai = within(screen.getByRole('region', { name: 'OpenAI' }))
    expect(openai.getByText('Exacto')).toBeInTheDocument()
    expect(openai.getByText('Oficial')).toBeInTheDocument()
  })

  it('lista los modelos de cada proveedor', () => {
    render(<App />)
    for (const name of ['GPT-6 Luna', 'GPT-6 Sol', 'GPT-6 Astra', 'Claude Haiku 5.5', 'Claude Sonnet 5.5', 'Claude Opus 5.5']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0)
    }
  })

  it('estima Claude con un rango y lo marca como estimado y supuesto', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'Summarize the following article in three key points and explain each with an example.')
    await waitFor(() => expect(num('openai-tokens')).toBeGreaterThan(0))
    const openai = num('openai-tokens')
    const claude = num('claude-tokens')
    expect(claude).toBeGreaterThan(openai)
    expect(screen.getByTestId('claude-range')).toHaveTextContent(/Rango probable: entre \d+ y \d+/)
    const claudePanel = within(screen.getByRole('region', { name: 'Claude' }))
    expect(claudePanel.getByText('Estimado')).toBeInTheDocument()
    expect(claudePanel.getByText('Supuesto')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Automático \(detectado: Prosa en inglés\)/ })).toBeInTheDocument()
  })

  it('cambia la estimación al elegir a mano el tipo de contenido', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'Resume el siguiente artículo en tres puntos clave y explica cada uno con un ejemplo.')
    await waitFor(() => expect(num('claude-tokens')).toBeGreaterThan(0))
    const before = num('claude-tokens')
    await user.selectOptions(screen.getByLabelText('Tipo de contenido'), 'codigo')
    expect(num('claude-tokens')).not.toBe(before)
    expect(screen.getByText('código', { selector: 'strong' })).toBeInTheDocument()
  })

  it('contrasta el rango de Claude con el conteo de ctok', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'Summarize the following article in three key points and explain each with an example.')
    await waitFor(() => expect(screen.getByTestId('claude-crosscheck-verdict')).toBeInTheDocument())
    // ctok cuenta 19 tokens de contenido para esta frase (valor de la librería original).
    expect(num('claude-crosscheck-tokens')).toBe(19)
    expect(screen.getByTestId('claude-crosscheck-verdict').getAttribute('data-verdict')).toMatch(/^(dentro|por-debajo|por-encima)$/)
    expect(screen.getByText('De terceros')).toBeInTheDocument()
  })

  it('no muestra veredicto con el cuadro vacío: el control cruzado vale 0', () => {
    render(<App />)
    expect(screen.getByTestId('claude-crosscheck-tokens')).toHaveTextContent('0')
    expect(screen.queryByTestId('claude-crosscheck-verdict')).not.toBeInTheDocument()
  })

  it('recorta un texto de más de 10.000 caracteres y avisa', async () => {
    render(<App />)
    fireEvent.change(textbox(), { target: { value: 'a'.repeat(10_050) } })
    expect(screen.getByText('10.000 / 10.000 caracteres')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('lo recortamos')
    await waitFor(() => expect(num('openai-tokens')).toBeGreaterThan(0))
  })

  it('borra el texto con el botón y vuelve a 0', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'hola')
    await user.click(screen.getByRole('button', { name: 'Borrar texto' }))
    expect(textbox()).toHaveValue('')
    expect(screen.getByTestId('openai-tokens')).toHaveTextContent('0')
    expect(screen.getByTestId('claude-tokens')).toHaveTextContent('0')
  })
})

describe('App: visor de tokens', () => {
  it('muestra los tokens exactos de OpenAI y reconstruye el texto', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByText(/Escribe un prompt arriba/)).toBeInTheDocument()
    await user.type(textbox(), 'hello world')
    await waitFor(() => expect(screen.getByTestId('token-viewer')).toBeInTheDocument())
    const viewer = screen.getByTestId('token-viewer')
    await waitFor(() => expect(viewer.querySelectorAll('.tok')).toHaveLength(2))
    expect(viewer.textContent).toBe('hello world')
  })

  it('el escenario reacciona al prompt escrito', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = Number(screen.getByTestId('sc-openai-input-typical').textContent?.replace(/\./g, ''))
    expect(before).toBe(0)
    await user.type(textbox(), 'Summarize the following article in three key points.')
    await waitFor(() => expect(Number(screen.getByTestId('sc-openai-input-typical').textContent?.replace(/\./g, ''))).toBeGreaterThan(0))
    expect(Number(screen.getByTestId('sc-claude-input-typical').textContent?.replace(/\./g, ''))).toBeGreaterThan(
      Number(screen.getByTestId('sc-openai-input-typical').textContent?.replace(/\./g, '')),
    )
  })
})
