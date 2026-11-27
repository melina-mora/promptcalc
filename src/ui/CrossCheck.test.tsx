import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { emptyCrossCheck } from '../engine'
import type { CrossCheckComparison } from '../engine'
import { CrossCheck } from './CrossCheck'
import type { CrossCheckState } from './useClaudeCrossCheck'

const ready = (tokens: number): CrossCheckState => ({ status: 'ready', result: { ...emptyCrossCheck(), tokens } })
const noop = () => {}

describe('CrossCheck', () => {
  it('se presenta como control de terceros y no oficial', () => {
    render(<CrossCheck state={ready(10)} comparison={null} onRetry={noop} />)
    expect(screen.getByText('De terceros')).toBeInTheDocument()
    expect(screen.getByText('No oficial')).toBeInTheDocument()
    expect(screen.getByTestId('claude-crosscheck-tokens')).toHaveTextContent('10')
  })

  it.each([
    ['dentro', /Cae dentro del rango/],
    ['por-debajo', /por debajo del rango.*se pasa/],
    ['por-encima', /por encima del rango.*se queda corta/],
  ] as const)('explica el veredicto "%s"', (verdict, text) => {
    const comparison: CrossCheckComparison = { verdict, difference: 0, differencePct: null }
    render(<CrossCheck state={ready(10)} comparison={comparison} onRetry={noop} />)
    const el = screen.getByTestId('claude-crosscheck-verdict')
    expect(el).toHaveTextContent(text)
    expect(el).toHaveAttribute('data-verdict', verdict)
  })

  it('dice cuánto se aparta el valor típico del de ctok', () => {
    render(<CrossCheck state={ready(40)} comparison={{ verdict: 'dentro', difference: 4, differencePct: 10 }} onRetry={noop} />)
    expect(screen.getByTestId('claude-crosscheck-verdict')).toHaveTextContent('mayor que el de ctok')
  })

  it('muestra que está calculando mientras no hay resultado', () => {
    render(<CrossCheck state={{ status: 'loading', result: null }} comparison={null} onRetry={noop} />)
    expect(screen.getByText(/Calculando el control cruzado/)).toBeInTheDocument()
    expect(screen.queryByTestId('claude-crosscheck-tokens')).not.toBeInTheDocument()
  })

  it('ofrece reintentar si falla la descarga', async () => {
    const onRetry = vi.fn()
    render(<CrossCheck state={{ status: 'error', result: null }} comparison={null} onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar el control cruzado')
    await userEvent.click(screen.getByRole('button', { name: 'inténtalo de nuevo' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('explica sus límites y cita la fuente', () => {
    render(<CrossCheck state={ready(10)} comparison={null} onRetry={noop} />)
    expect(screen.getByText(/Opus 5.5 cuenta 2 tokens más/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ctok: reconstrucción no oficial/ })).toHaveAttribute(
      'href',
      'https://github.com/sanderland/ctok',
    )
  })
})
