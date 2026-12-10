import { describe, expect, it, vi } from 'vitest'
import {
  buildSliderNumberInputModel,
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

const modelProps = {
  id: 'housing-surface-slider',
  instructionLabel: 'Choisissez une surface',
  value: 87,
  onValueChange: vi.fn(),
  onValueCommit: vi.fn(),
  min: 0,
  max: 300,
  inputMax: 999,
  unit: 'm²',
  hint: 'un 3 pièces',
}

describe('buildSliderNumberInputModel', () => {
  it('clamps the slider value to max and keeps the real value in aria-valuetext', () => {
    const model = buildSliderNumberInputModel({ ...modelProps, value: 400 })

    expect(model.slider.value).toEqual([300])
    expect(model.slider.thumbProps['aria-valuetext']).toBe(
      '400 m², un 3 pièces'
    )
  })

  it('prefixes the max label with + only above max', () => {
    expect(
      buildSliderNumberInputModel({ ...modelProps, value: 400 }).bounds.maxLabel
    ).toBe('+300 m²')
    expect(
      buildSliderNumberInputModel({ ...modelProps, value: 300 }).bounds.maxLabel
    ).toBe('300 m²')
  })

  it('keeps the slider on min when the value is null', () => {
    const model = buildSliderNumberInputModel({ ...modelProps, value: null })

    expect(model.slider.value).toEqual([0])
    expect(model.bounds.maxLabel).toBe('300 m²')
  })

  it('uses inputMax for the default error message', () => {
    const withInputMax = buildSliderNumberInputModel({
      ...modelProps,
      value: 400,
    })
    const withoutInputMax = buildSliderNumberInputModel({
      ...modelProps,
      value: 400,
      inputMax: undefined,
    })

    expect(withInputMax.editor.errorMessage).toBe(
      'Saisissez un nombre entier entre 0 et 999 m².'
    )
    expect(withoutInputMax.editor.errorMessage).toBe(
      'Saisissez un nombre entier entre 0 et 300 m².'
    )
  })
})
