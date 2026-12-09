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
  instructionLabel: 'Choisissez une surface',
  value: 87,
  onValueChange: vi.fn(),
  onValueCommit: vi.fn(),
  min: 0,
  max: 300,
  unit: 'm²',
  hint: 'environ un 3 pièces (2 chambres)',
  minLabel: '0 m²',
  maxLabel: '300 m²',
}

const editableProps = {
  editable: true,
  inputTestId: 'logement . surface',
  editLabel: 'Modifier la surface : 87 m²',
  keyboardHint: 'Entrée pour modifier',
  inputError: 'Saisissez un nombre entier entre 0 et 300 m².',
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
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the value without an edit button when not editable', () => {
    render(<SliderNumberInput {...baseProps} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(/87/)).toBeInTheDocument()
  })

  it('opens the editor on click and exposes an accessible text field', async () => {
    const user = userEvent.setup()
    render(<SliderNumberInput {...baseProps} {...editableProps} />)

    await user.click(
      screen.getByRole('button', { name: 'Modifier la surface : 87 m²' })
    )

    const input = screen.getByRole('textbox')

    expect(input).toHaveValue('87')
    expect(input).toHaveAttribute('data-testid', 'logement . surface')
    expect(input).toHaveAttribute('inputmode', 'numeric')
    expect(input).toHaveAttribute('aria-labelledby', 'question-label')
    expect(input).toHaveAttribute(
      'aria-describedby',
      'housing-surface-slider-instruction'
    )
    expect(input).toHaveFocus()
    expect(screen.getByText('Entrée pour modifier')).toBeInTheDocument()
  })

  it('opens the editor with the keyboard and restores focus on Escape', async () => {
    const user = userEvent.setup()
    render(<SliderNumberInput {...baseProps} {...editableProps} />)

    screen.getByRole('button', { name: 'Modifier la surface : 87 m²' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox')).toHaveFocus()

    await user.keyboard('{Escape}')

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Modifier la surface : 87 m²' })
      ).toHaveFocus()
    )
  })

  it('updates the value locally while typing without committing', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')

    expect(onValueChange).toHaveBeenLastCalledWith(120)
    expect(onValueCommit).not.toHaveBeenCalled()
  })

  it('commits on Enter and returns focus to the button', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')
    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(120)
    await waitFor(() => expect(screen.getByRole('button')).toHaveFocus())
  })

  it('commits on blur without stealing focus', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')
    await user.tab()

    expect(onValueCommit).toHaveBeenCalledWith(120)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('keeps an out-of-range value, shows an error and does not commit', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '400')
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('400')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 0 et 300 m².'
    )
    expect(screen.getByRole('textbox')).toHaveFocus()
  })

  it('keeps non-numeric input, shows an error and does not commit', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '12a3')
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('12a3')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 0 et 300 m².'
    )
  })

  it('does not commit an empty value', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 0 et 300 m².'
    )
  })

  it('clears the error when the value becomes valid', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '400')
    await user.keyboard('{Enter}')

    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, '300')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(300)
  })

  it('does not commit an invalid value on blur', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueCommit={onValueCommit}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '301')
    await user.tab()

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox')).toHaveValue('301')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 0 et 300 m².'
    )
  })

  it('does not update the slider locally for an invalid value', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editableProps}
        onValueChange={onValueChange}
      />
    )

    await user.click(screen.getByRole('button'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')

    expect(onValueChange).toHaveBeenLastCalledWith(120)

    onValueChange.mockClear()
    await user.type(input, '1')

    expect(input).toHaveValue('1201')
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
