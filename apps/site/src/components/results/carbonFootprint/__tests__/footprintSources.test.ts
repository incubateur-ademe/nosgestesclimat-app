import type { FootprintSource } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { describe, expect, it } from 'vitest'
import { getFootprintSourceRows } from '../footprintSources'

const t = (key: string) => key

const source = (title: string, average: number): FootprintSource => ({
  id: title,
  trackingId: title,
  ruleName: 'transport . voiture',
  title,
  locale: 'fr',
  display: 'always',
  average,
  impact: { title: `L'impact de ${title}`, text: '' },
  solutions: {
    title: 'Des solutions pour vous',
    intro: { targeted: '', everyone: '', none: '' },
  },
})

describe('getFootprintSourceRows', () => {
  it('formats values and averages in the unit that fits, tonnes spelled out', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          {
            source: source('Voiture', 994.4),
            value: 2345,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Avion', 0),
            value: 999.6,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Viande', 460),
            value: 49,
            actions: [],
            introText: '',
            equivalence: null,
          },
        ],
      },
      locale: 'fr',
      t,
      visibleCount: 3,
    })

    // `formatFootprint` picks the unit before rounding, so 999,6 kg reads
    // « 1 000 kg », and writes 0 in tonnes
    expect(
      rows.map(({ value, average }) => [value.label, average.label])
    ).toEqual([
      ['2,3 tonnes', '994 kg'],
      ['1\u202f000 kg', '0 tonne'],
      ['49 kg', '460 kg'],
    ])
  })

  it('shows each share of the total as a rounded percentage, « <1 % » for a tiny non-zero share', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          {
            source: source('Voiture', 0),
            value: 2345,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Avion', 0),
            value: 50,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Viande', 0),
            value: 49,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Services sociétaux', 0),
            value: 0,
            actions: [],
            introText: '',
            equivalence: null,
          },
        ],
      },
      locale: 'fr',
      t,
      visibleCount: 10,
    })

    // French percentages use a no-break space
    expect(rows.map(({ share }) => share)).toEqual([
      '23\u00a0%',
      '1\u00a0%',
      '<1\u00a0%',
      '0\u00a0%',
    ])
  })

  it('formats shares and values in English', () => {
    const [row] = getFootprintSourceRows({
      footprintSources: {
        total: 8000,
        sources: [
          {
            source: source('Car', 1292),
            value: 2000,
            actions: [],
            introText: '',
            equivalence: null,
          },
        ],
      },
      locale: 'en',
      t,
      visibleCount: 1,
    })

    expect([row.share, row.value.label, row.average.label]).toEqual([
      '25%',
      '2 tonnes',
      // `formatFootprint` makes a tonne singular below 2, as in French
      '1.3 tonne',
    ])
  })

  it('scales the bars to the largest displayed value, the user’s or an average', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          {
            source: source('Voiture', 1000),
            value: 2000,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Services sociétaux', 4000),
            value: 1500,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Avion', 0),
            value: 0,
            actions: [],
            introText: '',
            equivalence: null,
          },
        ],
      },
      locale: 'fr',
      t,
      visibleCount: 3,
    })

    expect(
      rows.map(({ value, average }) => [value.percent, average.percent])
    ).toEqual([
      [50, 25],
      [37.5, 100],
      [0, 0],
    ])
  })

  it('returns only the visible rows, with bars scaled on them alone', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          {
            source: source('Voiture', 1000),
            value: 2000,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Avion', 0),
            value: 1000,
            actions: [],
            introText: '',
            equivalence: null,
          },
          {
            source: source('Services sociétaux', 4000),
            value: 500,
            actions: [],
            introText: '',
            equivalence: null,
          },
        ],
      },
      locale: 'fr',
      t,
      visibleCount: 2,
    })

    expect(
      rows.map(({ title, value, average }) => [
        title,
        value.percent,
        average.percent,
      ])
    ).toEqual([
      ['Voiture', 100, 50],
      ['Avion', 50, 0],
    ])
  })

  it('draws no bar when every value is zero', () => {
    const [row] = getFootprintSourceRows({
      footprintSources: {
        total: 0,
        sources: [
          {
            source: source('Avion', 0),
            value: 0,
            actions: [],
            introText: '',
            equivalence: null,
          },
        ],
      },
      locale: 'fr',
      t,
      visibleCount: 10,
    })

    expect([row.share, row.value.percent, row.average.percent]).toEqual([
      '0 %',
      0,
      0,
    ])
  })
})
