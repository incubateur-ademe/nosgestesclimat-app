import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import PartTimeHousingMembersList from '../PartTimeHousingMembersList'
import type { PartTimeHousingMemberData } from '../types'

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string, options?: { number?: number }) =>
      fallback.replace('{{number}}', String(options?.number ?? '')),
  }),
}))

function ControlledList({
  initialMembers,
  onChange,
  canAdd = true,
}: {
  initialMembers: PartTimeHousingMemberData[]
  onChange: (members: PartTimeHousingMemberData[]) => void
  canAdd?: boolean
}) {
  const [members, setMembers] = useState(initialMembers)

  return (
    <PartTimeHousingMembersList
      members={members}
      canAdd={canAdd}
      onChange={(nextMembers) => {
        setMembers(nextMembers)
        onChange(nextMembers)
      }}
    />
  )
}

describe('PartTimeHousingMembersList', () => {
  it('adds an incomplete member with a stable id and focuses its first radio', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ControlledList initialMembers={[]} onChange={onChange} />)

    await user.click(
      screen.getByRole('button', { name: 'Ajouter une personne' })
    )

    expect(onChange).toHaveBeenCalledWith([{ id: 'member-0' }])
    expect(screen.getAllByRole('radio')[0]).toHaveFocus()
    expect(screen.getAllByRole('radio')[0]).not.toBeChecked()
  })

  it('updates a member through the controlled callback', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ControlledList
        initialMembers={[{ id: 'member-0', frequency: 'half' }]}
        onChange={onChange}
      />
    )

    await user.click(screen.getByRole('radio', { name: 'Les week-ends ¼' }))

    expect(onChange).toHaveBeenLastCalledWith([
      { id: 'member-0', frequency: 'quarter' },
    ])
  })

  it('focuses the nearest remaining member after removal', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ControlledList
        initialMembers={[
          { id: 'member-0', frequency: 'half' },
          { id: 'member-1', frequency: 'quarter' },
        ]}
        onChange={onChange}
      />
    )

    await user.click(
      screen.getByRole('button', { name: 'Retirer la personne 1' })
    )

    expect(onChange).toHaveBeenLastCalledWith([
      { id: 'member-1', frequency: 'quarter' },
    ])
    expect(screen.getAllByRole('radio')[0]).toHaveFocus()
  })

  it('focuses the add button after removing the last member', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ControlledList
        initialMembers={[{ id: 'member-0', frequency: 'half' }]}
        onChange={onChange}
      />
    )

    await user.click(
      screen.getByRole('button', { name: 'Retirer la personne 1' })
    )

    expect(onChange).toHaveBeenLastCalledWith([])
    expect(
      screen.getByRole('button', { name: 'Ajouter une personne' })
    ).toHaveFocus()
  })

  it('prevents addition when the parent disables it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ControlledList initialMembers={[]} onChange={onChange} canAdd={false} />
    )

    const addButton = screen.getByRole('button', {
      name: 'Ajouter une personne',
    })
    expect(addButton).toHaveAttribute('aria-disabled', 'true')
    await user.click(addButton)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('renders a semantic list with the explanatory content', () => {
    render(
      <ControlledList
        initialMembers={[{ id: 'member-0' }, { id: 'member-1' }]}
        onChange={vi.fn()}
      />
    )

    expect(screen.getByRole('list')).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(
      screen.getByText('Personnes présentes une partie du temps')
    ).toBeVisible()
    expect(screen.getByText(/Ne les comptez pas au-dessus/)).toBeVisible()
  })
})
