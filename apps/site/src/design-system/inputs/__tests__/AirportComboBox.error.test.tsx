import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import AirportComboBox from '../AirportComboBox'

vi.mock('airport-data-js/lite', () => {
  throw new Error('Airport data import failed')
})

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, defaultValue?: string) => defaultValue ?? _key,
  }),
}))

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserver {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
  )

  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  )

  vi.stubGlobal('PointerEvent', MouseEvent)

  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    value: vi.fn(),
  })
  Object.defineProperty(Element.prototype, 'hasPointerCapture', {
    configurable: true,
    value: vi.fn(() => false),
  })
  Object.defineProperty(Element.prototype, 'setPointerCapture', {
    configurable: true,
    value: vi.fn(),
  })
  Object.defineProperty(Element.prototype, 'releasePointerCapture', {
    configurable: true,
    value: vi.fn(),
  })
})

describe('AirportComboBox load error', () => {
  it('shows an accessible retry action when the airport library cannot be loaded', async () => {
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger la liste des aéroports'
    )

    expect(
      screen.getByRole('button', { name: 'Réessayer' })
    ).toBeInTheDocument()
  })
})
