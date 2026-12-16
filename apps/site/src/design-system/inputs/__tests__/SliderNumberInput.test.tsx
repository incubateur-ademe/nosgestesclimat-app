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

const editorProps = {
  inputTestId: 'logement . surface',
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

  it('always renders an editable text field with the current value', () => {
    render(<SliderNumberInput {...baseProps} {...editorProps} />)

    const input = screen.getByRole('textbox')

    expect(input).toHaveValue('87')
    expect(input).toHaveAttribute('data-testid', 'logement . surface')
    expect(input).toHaveAttribute('inputmode', 'numeric')
    expect(input).toHaveAttribute('aria-labelledby', 'question-label')
    expect(input).toHaveAttribute(
      'aria-describedby',
      'housing-surface-slider-instruction'
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('displays 0 when the value is null', () => {
    render(<SliderNumberInput {...baseProps} {...editorProps} value={null} />)

    expect(screen.getByRole('textbox')).toHaveValue('0')
  })

  it('does not update state while typing', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')

    expect(input).toHaveValue('120')
    expect(onValueChange).not.toHaveBeenCalled()
    expect(onValueCommit).not.toHaveBeenCalled()
  })

  it('commits on blur when the value changed', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')
    await user.tab()

    expect(onValueCommit).toHaveBeenCalledWith(120, 'text')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not commit on blur when the value is unchanged', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.click(input)
    await user.tab()

    expect(onValueCommit).not.toHaveBeenCalled()
  })

  it('does not commit on blur when the value is null and the text input value draft is 0', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        value={null}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.click(input)
    await user.tab()

    expect(onValueCommit).not.toHaveBeenCalled()
  })

  it('commits on Enter and blurs the input', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '120')
    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(120, 'text')
    await waitFor(() => expect(input).not.toHaveFocus())
  })

  it('keeps focus and shows an error on Enter with an out-of-range value', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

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
    expect(input).toHaveFocus()
  })

  it('keeps an out-of-range value on blur and does not commit', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '301')
    await user.tab()

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(input).toHaveValue('301')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 0 et 300 m².'
    )
  })

  it('keeps non-numeric input, shows an error and does not commit', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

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

  it('does not commit an empty value and shows an error', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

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
        {...editorProps}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '400')
    await user.keyboard('{Enter}')

    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, '300')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(300, 'text')
  })

  it('restores the committed value on Escape and keeps focus', async () => {
    const user = userEvent.setup()
    render(<SliderNumberInput {...baseProps} {...editorProps} />)

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '400')
    await user.keyboard('{Enter}')

    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(input).toHaveValue('87')
    expect(input).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('replaces an invalid text input value draft and clears the error when the value changes externally', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <SliderNumberInput {...baseProps} {...editorProps} />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '400')
    await user.tab()

    expect(screen.getByRole('alert')).toBeInTheDocument()

    rerender(<SliderNumberInput {...baseProps} {...editorProps} value={120} />)

    expect(input).toHaveValue('120')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('pins the slider at max and prefixes the max label above max', () => {
    render(
      <SliderNumberInput
        {...baseProps}
        {...editorProps}
        inputMax={999}
        value={400}
      />
    )

    const slider = screen.getByRole('slider')

    expect(slider).toHaveAttribute('aria-valuenow', '300')
    expect(slider).toHaveAttribute('aria-valuemax', '300')
    expect(slider).toHaveAttribute(
      'aria-valuetext',
      '400 m², environ un 3 pièces (2 chambres)'
    )
    expect(screen.getByText('+300 m²')).toBeInTheDocument()
  })

  it('does not prefix the max label when the value is exactly max', () => {
    render(<SliderNumberInput {...baseProps} {...editorProps} value={300} />)

    expect(screen.getByText('300 m²')).toBeInTheDocument()
    expect(screen.queryByText('+300 m²')).not.toBeInTheDocument()
  })

  it('accepts a text value up to inputMax', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        inputTestId="logement . surface"
        inputMax={999}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '999')
    await user.keyboard('{Enter}')

    expect(onValueCommit).toHaveBeenCalledWith(999, 'text')
  })

  it('rejects a text value above inputMax', async () => {
    const user = userEvent.setup()
    const onValueCommit = vi.fn()
    render(
      <SliderNumberInput
        {...baseProps}
        inputTestId="logement . surface"
        inputMax={999}
        onValueCommit={onValueCommit}
      />
    )

    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, '1000')
    await user.keyboard('{Enter}')

    expect(onValueCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saisissez un nombre entier entre 0 et 999 m².'
    )
  })
})
