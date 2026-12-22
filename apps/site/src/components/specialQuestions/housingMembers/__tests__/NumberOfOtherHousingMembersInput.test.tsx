import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import NumberOfOtherHousingMembersInput from '../NumberOfOtherHousingMembersInput'

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}))

describe('NumberOfOtherHousingMembersInput', () => {
  it('labels the input and its description', () => {
    render(<NumberOfOtherHousingMembersInput value={0} onChange={vi.fn()} />)

    expect(
      screen.getByRole('textbox', {
        name: 'Les autres personnes qui vivent chez vous',
      })
    ).toHaveAttribute('aria-describedby', 'other-housing-members-description')
    expect(screen.getByText('Conjoint, enfants, colocataires…')).toBeVisible()
  })

  it('increments and decrements with accessible buttons', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <NumberOfOtherHousingMembersInput value={1} onChange={onChange} />
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Ajouter une autre personne au foyer',
      })
    )
    expect(onChange).toHaveBeenLastCalledWith(2)

    rerender(<NumberOfOtherHousingMembersInput value={2} onChange={onChange} />)
    await user.click(
      screen.getByRole('button', {
        name: 'Retirer une autre personne du foyer',
      })
    )
    expect(onChange).toHaveBeenLastCalledWith(1)
  })

  it('prevents values outside the bounds', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <NumberOfOtherHousingMembersInput value={0} onChange={onChange} />
    )

    const decrement = screen.getByRole('button', {
      name: 'Retirer une autre personne du foyer',
    })
    expect(decrement).toHaveAttribute('aria-disabled', 'true')
    await user.click(decrement)
    expect(onChange).not.toHaveBeenCalled()

    rerender(
      <NumberOfOtherHousingMembersInput
        value={29}
        max={29}
        onChange={onChange}
      />
    )
    onChange.mockClear()
    const increment = screen.getByRole('button', {
      name: 'Ajouter une autre personne au foyer',
    })
    expect(increment).toHaveAttribute('aria-disabled', 'true')
    await user.click(increment)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('accepts integer text entry and rejects decimals above the bounds', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<NumberOfOtherHousingMembersInput value={0} onChange={onChange} />)
    const input = screen.getByRole('textbox', {
      name: 'Les autres personnes qui vivent chez vous',
    })

    await user.clear(input)
    await user.type(input, '3')
    expect(onChange).toHaveBeenLastCalledWith(3)

    onChange.mockClear()
    fireEvent.change(input, { target: { value: '1.5' } })
    expect(onChange).not.toHaveBeenCalledWith(1.5)

    fireEvent.change(input, { target: { value: '30' } })
    expect(onChange).not.toHaveBeenCalledWith(30)
  })
})
