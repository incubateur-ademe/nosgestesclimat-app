const IOS_DEVICE_USER_AGENT_REGEX = /iPhone|iPad|iPod/i
const IOS_VERSION_REGEX = /OS (\d+)[._]\d+/
const MACINTOSH_USER_AGENT_REGEX = /Macintosh/i
const SAFARI_VERSION_REGEX = /Version\/(\d+)(?:\.\d+)?/i

export function getIOSMajorVersion(
  userAgent: string,
  maxTouchPoints: number
): number | null {
  const isIOSDevice = IOS_DEVICE_USER_AGENT_REGEX.test(userAgent)
  const isIPadOSDesktop =
    MACINTOSH_USER_AGENT_REGEX.test(userAgent) && maxTouchPoints > 1

  if (!isIOSDevice && !isIPadOSDesktop) return null

  if (isIOSDevice) {
    const osMatch = IOS_VERSION_REGEX.exec(userAgent)
    if (osMatch) return parseInt(osMatch[1], 10)
  }

  if (isIPadOSDesktop) {
    const safariVersionMatch = SAFARI_VERSION_REGEX.exec(userAgent)
    if (safariVersionMatch) return parseInt(safariVersionMatch[1], 10)
  }

  return null
}

export function isIOSVersionBeforeOrEqual18(
  userAgent: string,
  maxTouchPoints: number
): boolean {
  const majorVersion = getIOSMajorVersion(userAgent, maxTouchPoints)
  return majorVersion !== null && majorVersion <= 18
}
