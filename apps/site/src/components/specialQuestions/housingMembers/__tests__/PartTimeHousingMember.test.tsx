import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import PartTimeHousingMember from '../PartTimeHousingMember'

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string, options?: { number?: number }) =>
      fallback.replace('{{number}}', String(options?.number ?? '')),
  }),
}))

describe('PartTimeHousingMember', () => {
  it('renders four unselected native radio choices', () => {
    render(
      <PartTimeHousingMember
        member={{ id: 'member-1' }}
        personNumber={1}
        onChange={vi.fn()}
        onRemove={vi.fn()}
      />
    )

    expect(screen.getByRole('group', { name: 'Personne 1' })).toBeVisible()
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(4)
    radios.forEach((radio) => expect(radio).not.toBeChecked())
  })

  it('emits the selected frequency without losing the member id', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <PartTimeHousingMember
        member={{ id: 'member-1' }}
        personNumber={1}
        onChange={onChange}
        onRemove={vi.fn()}
      />
    )

    await user.click(
      screen.getByRole('radio', {
        name: 'La moitié du temps garde alternée, ½',
      })
    )

    expect(onChange).toHaveBeenCalledWith({
      id: 'member-1',
      frequency: 'half',
    })
  })

  it('shows the controlled selected frequency', () => {
    render(
      <PartTimeHousingMember
        member={{ id: 'member-1', frequency: 'threeQuarters' }}
        personNumber={1}
        onChange={vi.fn()}
        onRemove={vi.fn()}
      />
    )

    expect(
      screen.getByRole('radio', { name: 'La plupart du temps ¾' })
    ).toBeChecked()
  })

  it('emits removal with an accessible person-specific name', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(
      <PartTimeHousingMember
        member={{ id: 'member-1' }}
        personNumber={2}
        onChange={vi.fn()}
        onRemove={onRemove}
      />
    )

    await user.click(
      screen.getByRole('button', { name: 'Retirer la personne 2' })
    )
    expect(onRemove).toHaveBeenCalledWith('member-1')
  })

  it('disables frequencies that would exceed the housing limit', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <PartTimeHousingMember
        member={{ id: 'member-1' }}
        personNumber={1}
        onChange={onChange}
        onRemove={vi.fn()}
        disabledFrequencies={['threeQuarters']}
      />
    )

    const disabledRadio = screen.getByRole('radio', {
      name: 'La plupart du temps ¾',
    })
    expect(disabledRadio).toBeDisabled()
    await user.click(disabledRadio)
    expect(onChange).not.toHaveBeenCalled()
  })
})
