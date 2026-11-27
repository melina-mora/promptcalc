import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

const textbox = () => screen.getByRole('textbox', { name: 'Tu prompt' })

describe('App', () => {
  it('muestra 0 tokens y el contador vacío al empezar', () => {
    render(<App />)
    expect(screen.getByTestId('openai-tokens')).toHaveTextContent('0')
    expect(screen.getByText('0 / 10.000 caracteres')).toBeInTheDocument()
  })

  it('cuenta los tokens exactos de OpenAI mientras se escribe', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'hello world')
    await waitFor(() => expect(screen.getByTestId('openai-tokens')).toHaveTextContent('2'))
    expect(screen.getByText('11 / 10.000 caracteres')).toBeInTheDocument()
    expect(screen.getByText('Exacto')).toBeInTheDocument()
    expect(screen.getByText('Oficial')).toBeInTheDocument()
  })

  it('lista los modelos que comparten el conteo', () => {
    render(<App />)
    for (const name of ['GPT-6 Luna', 'GPT-6 Sol', 'GPT-6 Astra']) {
      expect(screen.getByText(name)).toBeInTheDocument()
    }
  })

  it('recorta un texto de más de 10.000 caracteres y avisa', async () => {
    render(<App />)
    fireEvent.change(textbox(), { target: { value: 'a'.repeat(10_050) } })
    expect(screen.getByText('10.000 / 10.000 caracteres')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('lo recortamos')
    await waitFor(() => expect(Number(screen.getByTestId('openai-tokens').textContent?.replace(/\./g, ''))).toBeGreaterThan(0))
  })

  it('borra el texto con el botón y vuelve a 0', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(textbox(), 'hola')
    await user.click(screen.getByRole('button', { name: 'Borrar texto' }))
    expect(textbox()).toHaveValue('')
    expect(screen.getByTestId('openai-tokens')).toHaveTextContent('0')
  })

  it('explica que Claude llega después y que será una estimación', () => {
    render(<App />)
    expect(screen.getByText('Próximamente')).toBeInTheDocument()
    expect(screen.getByText(/rango estimado/)).toBeInTheDocument()
  })
})
