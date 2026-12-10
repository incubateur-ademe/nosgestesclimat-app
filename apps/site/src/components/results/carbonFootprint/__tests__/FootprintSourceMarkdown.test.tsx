import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import FootprintSourceMarkdown from '../FootprintSourceMarkdown'

const renderMarkdown = (markdown: string) =>
  render(<FootprintSourceMarkdown>{markdown}</FootprintSourceMarkdown>)

describe('FootprintSourceMarkdown', () => {
  it.each([
    { emoji: '⛽', label: 'a plain emoji' },
    { emoji: '❄️', label: 'an emoji with a variation selector' },
    { emoji: '🏗️', label: 'another emoji with a variation selector' },
  ])('uses $label leading an item as its bullet', ({ emoji }) => {
    renderMarkdown(`- ${emoji} Le **kérosène** brûlé`)

    const item = screen.getByRole('listitem')
    expect(item).toHaveClass('list-none')
    const bullet = item.firstElementChild
    expect(bullet).toHaveAttribute('aria-hidden', 'true')
    expect(bullet).toHaveTextContent(emoji)
    expect(item.textContent).toBe(`${emoji}Le kérosène brûlé`)
  })

  it('keeps the normal bullet for an item without a leading emoji', () => {
    renderMarkdown('- le **café**')

    const item = screen.getByRole('listitem')
    expect(item).not.toHaveClass('list-none')
    expect(item.querySelector('[aria-hidden]')).toBeNull()
    expect(item.textContent).toBe('le café')
  })

  it('renders paragraphs, bold and links', () => {
    renderMarkdown(
      "Les émissions viennent :\n\n- ⛽ de l'**énergie**\n\nVoir [la méthodologie](/documentation)."
    )

    expect(screen.getByText('Les émissions viennent :').tagName).toBe('P')
    expect(screen.getByText('énergie').tagName).toBe('STRONG')
    expect(
      screen.getByRole('link', { name: 'la méthodologie' })
    ).toHaveAttribute('href', '/documentation')
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })
})
