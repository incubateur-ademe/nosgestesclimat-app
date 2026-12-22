import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import YouAreAlreadyAccountedFor from '../YouAreAlreadyAccountedFor'

describe('YouAreAlreadyAccountedFor', () => {
  it('shows that the respondent is already counted as one person', () => {
    const { container } = render(<YouAreAlreadyAccountedFor />)

    expect(screen.getByText('Vous êtes déjà compté')).toBeVisible()
    expect(screen.getByText('1 personne')).toBeVisible()
    expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBe(2)
  })
})
