import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import SliderNumberInput from '../SliderNumberInput'

const baseProps = {
  id: 'housing-surface-slider',
  instructionLabel:
    'Déplacez le curseur pour indiquer la surface de votre logement :',
  value: 87,
  onValueChange: vi.fn(),
  onValueCommit: vi.fn(),
  min: 0,
  max: 300,
  inputMax: 999,
  unit: 'm²',
  hint: 'environ un 3 pièces (2 chambres)',
  minLabel: '0 m²',
  maxLabel: '300 m² et +',
  exactValueLabel: 'Surface exacte',
  exactValueMention: 'Facultatif',
  exactValueDescription:
    'Votre logement fait plus de 300 m² ? Précisez sa surface pour un résultat plus juste.',
  exactValuePlaceholder: 'Ex : 350',
  inputTestId: 'logement . surface',
  inputError: 'Saisissez un nombre entier entre 301 et 999 m².',
}

describe('SliderNumberInput', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn()
        unobserve = vi.fn()
        disconnect = vi.fn()
      }
    )
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        matches: false,
        media: '',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    )
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the slider and the current value without a text field below max', () => {
    render(<SliderNumberInput {...baseProps} />)

    expect(
      screen.getByTestId('housing-surface-slider-value')
    ).toHaveTextContent('87 m²')
    expect(
      screen.getByText('environ un 3 pièces (2 chambres)')
    ).toBeInTheDocument()
    expect(screen.getByText('0 m²')).toBeInTheDocument()
    expect(screen.getByText('300 m² et +')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(
      screen.queryByTestId('housing-surface-slider-exact-value')
    ).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('')
  })

  it('exposes the slider accessible name, description and value text', () => {
    render(<SliderNumberInput {...baseProps} />)

    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('aria-labelledby', 'question-label')
    expect(slider).toHaveAttribute(
      'aria-describedby',
      'housing-surface-slider-instruction'
    )
    expect(slider).toHaveAttribute(
      'aria-valuetext',
      '87 m², environ un 3 pièces (2 chambres)'
    )
    expect(slider).toHaveAttribute('aria-valuemin', '0')
    expect(slider).toHaveAttribute('aria-valuemax', '300')
    expect(slider).toHaveAttribute('aria-valuenow', '87')
  })

  it('displays the current value dynamically from the slider value', () => {
    const { rerender } = render(
      <SliderNumberInput {...baseProps} value={300} />
    )
    expect(
      screen.getByTestId('housing-surface-slider-value')
    ).toHaveTextContent('300 m²')

    rerender(<SliderNumberInput {...baseProps} value={350} />)
    expect(
      screen.getByTestId('housing-surface-slider-value')
    ).toHaveTextContent('350 m²')
  })

  it('does not display the exact value tile at 299 m² or when no value is set', () => {
    const { rerender } = render(
      <SliderNumberInput {...baseProps} value={299} />
    )
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    rerender(<SliderNumberInput {...baseProps} value={null} />)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(
      screen.getByTestId('housing-surface-slider-value')
    ).toHaveTextContent('0 m²')
  })

  it('shows the exact value tile and an empty optional field at max', () => {
    render(<SliderNumberInput {...baseProps} value={300} />)

    const tile = screen.getByTestId('housing-surface-slider-exact-value')
    expect(tile).toBeVisible()
    expect(
      screen.getByRole('textbox', { name: /Surface exacte Facultatif/ })
    ).toHaveAttribute('placeholder', 'Ex : 350')
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(screen.getByRole('textbox')).not.toBeRequired()
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid')
    expect(
      screen.getByText(
        'Votre logement fait plus de 300 m² ? Précisez sa surface pour un résultat plus juste.'
      )
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Surface exacte. Votre logement fait plus de 300 m² ? Précisez sa surface pour un résultat plus juste.'
    )
  })

  it('prefills the exact value tile when the current value is above max', () => {
    render(<SliderNumberInput {...baseProps} value={350} />)

    const input = screen.getByRole('textbox')
    expect(input).toHaveValue('350')
    expect(input).toHaveAttribute(
      'aria-describedby',
      'housing-surface-slider-exact-value-description housing-surface-slider-exact-value-unit'
    )
  })

  it('does not update state while typing', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '350')

    expect(input).toHaveValue('350')
    expect(onValueChange).not.toHaveBeenCalled()
    expect(onValueCommit).not.toHaveBeenCalled()
  })

  it('commits on blur when the exact value changed', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '350')
    await user.tab()

    expect(onValueCommit).toHaveBeenCalledWith(350)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('commits on Enter and blurs the input', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '350')
    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(350)
    await waitFor(() => expect(input).not.toHaveFocus())
  })

  it('leaves an empty optional field without error and restores the committed value', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    const { rerender } = render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.click(input)
    await user.tab()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('')

    rerender(
      <SliderNumberInput
        {...baseProps}
        value={350}
        onValueCommit={onValueCommit}
      />
    )
    await user.clear(input)
    await user.tab()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('350')
  })

  it('keeps focus and shows an error on Enter with a value below 301', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '250')
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('250')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 301 et 999 m².'
    )
    expect(input).toHaveFocus()
  })

  it('rejects a value above inputMax', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '1000')
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 301 et 999 m².'
    )
  })

  it('keeps non-numeric input, shows an error and does not commit', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '35a0')
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('35a0')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 301 et 999 m².'
    )
  })

  it('clears the error when the value becomes valid', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '250')
    await user.keyboard('{Enter}')

    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, '350')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(350)
  })

  it('restores the committed value on Escape and keeps focus', async () => {
    const user = userEvent.setup()
    render(<SliderNumberInput {...baseProps} value={350} />)

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '250')
    await user.keyboard('{Enter}')

    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(input).toHaveValue('350')
    expect(input).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('replaces an invalid text input value draft and clears the error when the value changes externally', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <SliderNumberInput {...baseProps} value={300} />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '250')
    await user.tab()

    expect(screen.getByRole('alert')).toBeInTheDocument()

    rerender(<SliderNumberInput {...baseProps} value={350} />)

    expect(input).toHaveValue('350')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('pins the slider at max and uses the max label as provided above max', () => {
    render(<SliderNumberInput {...baseProps} inputMax={999} value={400} />)

    const slider = screen.getByRole('slider')

    expect(slider).toHaveAttribute('aria-valuenow', '300')
    expect(slider).toHaveAttribute('aria-valuemax', '300')
    expect(slider).toHaveAttribute(
      'aria-valuetext',
      '400 m², environ un 3 pièces (2 chambres)'
    )
    expect(screen.getByText('300 m² et +')).toBeInTheDocument()
  })

  it('accepts a text value up to inputMax', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        value={300}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.type(input, '999')
    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(999)
  })
})
