import type { FootprintSource } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { describe, expect, it } from 'vitest'
import { getFootprintSourceRows } from '../footprintSources'

const source = (title: string, average: number): FootprintSource => ({
  id: title,
  ruleName: 'transport . voiture',
  title,
  locale: 'fr',
  display: 'always',
  average,
  impact: { title: `L'impact de ${title}` },
  solutions: { title: 'Des solutions pour vous' },
})

describe('getFootprintSourceRows', () => {
  it('formats values in tonnes with one decimal from 995 kg, in kg below', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          { source: source('Voiture', 994.4), value: 2345 },
          { source: source('Avion', 0), value: 995 },
          { source: source('Viande', 450), value: 994.6 },
        ],
      },
      locale: 'fr',
      visibleCount: 3,
    })

    expect(
      rows.map(({ value, average }) => [value.label, average.label])
    ).toEqual([
      ['2,3 t', '994 kg'],
      ['1,0 t', '0 kg'],
      ['1,0 t', '450 kg'],
    ])
  })

  it('rounds tonnes from the raw value, not from the value rounded to the kg', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          { source: source('Voiture', 994.5), value: 1049.6 },
          { source: source('Avion', 0), value: 1050 },
        ],
      },
      locale: 'fr',
      visibleCount: 2,
    })

    expect(
      rows.map(({ value, average }) => [value.label, average.label])
    ).toEqual([
      ['1,0 t', '1,0 t'],
      ['1,1 t', '0 kg'],
    ])
  })

  it('shows each share of the total as a rounded percentage, « <1 % » for a tiny non-zero share', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          { source: source('Voiture', 0), value: 2345 },
          { source: source('Avion', 0), value: 50 },
          { source: source('Viande', 0), value: 49 },
          { source: source('Services sociétaux', 0), value: 0 },
        ],
      },
      locale: 'fr',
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
        sources: [{ source: source('Car', 1292), value: 2000 }],
      },
      locale: 'en',
      visibleCount: 1,
    })

    expect([row.share, row.value.label, row.average.label]).toEqual([
      '25%',
      '2.0 t',
      '1.3 t',
    ])
  })

  it('scales the bars to the largest displayed value, the user’s or an average', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        sources: [
          { source: source('Voiture', 1000), value: 2000 },
          { source: source('Services sociétaux', 4000), value: 1500 },
          { source: source('Avion', 0), value: 0 },
        ],
      },
      locale: 'fr',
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
          { source: source('Voiture', 1000), value: 2000 },
          { source: source('Avion', 0), value: 1000 },
          { source: source('Services sociétaux', 4000), value: 500 },
        ],
      },
      locale: 'fr',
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

  it('gives values that read the same the same bar length', () => {
    const rows = getFootprintSourceRows({
      footprintSources: {
        total: 10000,
        // 2 049 and 1 951 kg both read « 2,0 t », 449.6 and 450.4 kg « 450 kg »
        sources: [
          { source: source('Voiture', 1951), value: 2049 },
          { source: source('Viande', 450.4), value: 449.6 },
        ],
      },
      locale: 'fr',
      visibleCount: 10,
    })

    expect(
      rows.map(({ value, average }) => [value.percent, average.percent])
    ).toEqual([
      [100, 100],
      [22.5, 22.5],
    ])
  })

  it('draws no bar when every value is zero', () => {
    const [row] = getFootprintSourceRows({
      footprintSources: {
        total: 0,
        sources: [{ source: source('Avion', 0), value: 0 }],
      },
      locale: 'fr',
      visibleCount: 10,
    })

    expect([row.share, row.value.percent, row.average.percent]).toEqual([
      '0 %',
      0,
      0,
    ])
  })
})
