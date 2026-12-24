import type { Situation } from '@nosgestesclimat/simulator'
import { describe, expect, it } from 'vitest'
import { matchesElectricitySurveySituation } from '../useElectricitySurvey'

const PV_PRESENT = 'logement . électricité . photovoltaique . présent'
const AUTOCONSUMPTION_SHARE =
  'logement . électricité . photovoltaique . part autoconsommation'
const PRECISE_CONSUMPTION =
  'logement . électricité . réseau . consommation précise'
const INVOICE_CONSUMPTION =
  'logement . électricité . réseau . consommation via factures'

const matches = (entries: Situation) =>
  matchesElectricitySurveySituation(entries)

describe('matchesElectricitySurveySituation', () => {
  it('matches a photovoltaics owner who typed an annual consumption', () => {
    expect(
      matches({
        [PV_PRESENT]: 'oui',
        [AUTOCONSUMPTION_SHARE]: 60,
        [PRECISE_CONSUMPTION]: 4500,
      })
    ).toBe(true)
  })

  it('matches a photovoltaics owner who typed a monthly bill', () => {
    expect(
      matches({
        [PV_PRESENT]: 'oui',
        [AUTOCONSUMPTION_SHARE]: 60,
        [INVOICE_CONSUMPTION]: 120,
      })
    ).toBe(true)
  })

  it('ignores a photovoltaics owner without any consumption input', () => {
    expect(matches({ [PV_PRESENT]: 'oui', [AUTOCONSUMPTION_SHARE]: 60 })).toBe(
      false
    )
  })

  it('ignores a consumption input without photovoltaics', () => {
    expect(
      matches({
        [PV_PRESENT]: 'non',
        [AUTOCONSUMPTION_SHARE]: 60,
        [PRECISE_CONSUMPTION]: 4500,
      })
    ).toBe(false)
  })

  it('ignores a zero consumption input', () => {
    expect(
      matches({
        [PV_PRESENT]: 'oui',
        [AUTOCONSUMPTION_SHARE]: 60,
        [PRECISE_CONSUMPTION]: 0,
      })
    ).toBe(false)
  })

  it('ignores a photovoltaics owner who did not answer the autoconsumption share', () => {
    expect(matches({ [PV_PRESENT]: 'oui', [PRECISE_CONSUMPTION]: 4500 })).toBe(
      false
    )
  })

  it('ignores a zero autoconsumption share', () => {
    expect(
      matches({
        [PV_PRESENT]: 'oui',
        [AUTOCONSUMPTION_SHARE]: 0,
        [PRECISE_CONSUMPTION]: 4500,
      })
    ).toBe(false)
  })
})
