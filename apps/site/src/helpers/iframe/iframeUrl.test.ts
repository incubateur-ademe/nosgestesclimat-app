import { describe, expect, it } from 'vitest'
import { buildStandaloneUrl } from './iframeUrl'

describe('buildStandaloneUrl', () => {
  it('removes the iframe-only params and keeps the integratorUrl and page context', () => {
    expect(
      buildStandaloneUrl(
        'https://nosgestesclimat.fr/fr/simulateur/bilan?iframe=true&integratorUrl=https%3A%2F%2Fexample.org&shareData=true&onlySimulation=true&region=CH&utm_source=partner#top'
      )
    ).toBe(
      'https://nosgestesclimat.fr/fr/simulateur/bilan?integratorUrl=https%3A%2F%2Fexample.org&region=CH&utm_source=partner#top'
    )
  })

  it('keeps the URL unchanged when there is no iframe-only param', () => {
    expect(
      buildStandaloneUrl(
        'https://nosgestesclimat.fr/fr/accueil-iframe?utm_campaign=test'
      )
    ).toBe('https://nosgestesclimat.fr/fr/accueil-iframe?utm_campaign=test')
  })

  it('returns the input when the URL is invalid', () => {
    expect(buildStandaloneUrl('not-a-url')).toBe('not-a-url')
  })
})
