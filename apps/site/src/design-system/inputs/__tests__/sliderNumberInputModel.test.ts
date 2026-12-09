import { describe, expect, it } from 'vitest'
import {
  formatBoundLabel,
  formatValue,
  formatValueText,
  parseDraftValue,
} from '../sliderNumberInput/sliderNumberInputModel'

describe('parseDraftValue', () => {
  it('returns the integer for a valid draft within bounds', () => {
    expect(parseDraftValue('120', 0, 300)).toBe(120)
  })

  it('accepts values equal to the bounds', () => {
    expect(parseDraftValue('0', 0, 300)).toBe(0)
    expect(parseDraftValue('300', 0, 300)).toBe(300)
  })

  it('rejects values outside the bounds', () => {
    expect(parseDraftValue('301', 0, 300)).toBeNull()
  })

  it('rejects an empty draft', () => {
    expect(parseDraftValue('', 0, 300)).toBeNull()
  })

  it('rejects non-numeric drafts', () => {
    expect(parseDraftValue('12a3', 0, 300)).toBeNull()
    expect(parseDraftValue(' 12', 0, 300)).toBeNull()
  })

  it('rejects signed and decimal numbers', () => {
    expect(parseDraftValue('-5', 0, 300)).toBeNull()
    expect(parseDraftValue('12.5', 0, 300)).toBeNull()
  })
})

describe('formatValue', () => {
  it('appends the unit when present', () => {
    expect(formatValue(87, 'm²')).toBe('87 m²')
  })

  it('returns only the number without a unit', () => {
    expect(formatValue(87)).toBe('87')
  })
})

describe('formatBoundLabel', () => {
  it('prefers the provided label', () => {
    expect(formatBoundLabel({ label: '0 m²', bound: 0, unit: 'm²' })).toBe(
      '0 m²'
    )
  })

  it('formats the bound when no label is provided', () => {
    expect(formatBoundLabel({ bound: 300, unit: 'm²' })).toBe('300 m²')
  })
})

describe('formatValueText', () => {
  it('joins the value and the hint', () => {
    expect(
      formatValueText({ value: 87, unit: 'm²', hint: 'un 3 pièces' })
    ).toBe('87 m², un 3 pièces')
  })

  it('omits the hint when absent', () => {
    expect(formatValueText({ value: 87, unit: 'm²' })).toBe('87 m²')
  })
})
