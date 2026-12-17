const IFRAME_ONLY_PARAMS = [
  'iframe',
  'integratorUrl',
  'shareData',
  'onlySimulation',
]

export function buildStandaloneUrl(href: string): string {
  try {
    const url = new URL(href)

    IFRAME_ONLY_PARAMS.forEach((param) => {
      url.searchParams.delete(param)
    })

    return url.toString()
  } catch {
    return href
  }
}
