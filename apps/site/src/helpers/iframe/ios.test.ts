import { describe, expect, it } from 'vitest'
import { getIOSMajorVersion, isIOSVersionBeforeOrEqual18 } from './ios'

const IPHONE_IOS_17_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const IPHONE_IOS_18_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const IPHONE_IOS_18_1_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const IPHONE_IOS_19_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'
const IPHONE_CHROME_IOS_17_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.6422.51 Mobile/15E148 Safari/604.1'
const IPADOS_DESKTOP_17_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
const IPADOS_DESKTOP_18_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
const IPADOS_DESKTOP_19_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15'
const MACOS_SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36'

describe('getIOSMajorVersion', () => {
  it('reads the iOS version from an iPhone user agent', () => {
    expect(getIOSMajorVersion(IPHONE_IOS_17_UA, 5)).toBe(17)
  })

  it('reads the iOS version from a Chrome iOS user agent', () => {
    expect(getIOSMajorVersion(IPHONE_CHROME_IOS_17_UA, 5)).toBe(17)
  })

  it('reads the iPadOS version from a desktop user agent with touch support', () => {
    expect(getIOSMajorVersion(IPADOS_DESKTOP_17_UA, 5)).toBe(17)
  })

  it('returns null for a macOS desktop user agent', () => {
    expect(getIOSMajorVersion(MACOS_SAFARI_UA, 0)).toBeNull()
  })

  it('returns null for an Android user agent', () => {
    expect(getIOSMajorVersion(ANDROID_UA, 5)).toBeNull()
  })

  it('returns null when the version is missing', () => {
    const webviewUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'

    expect(getIOSMajorVersion(webviewUa, 5)).toBeNull()
  })
})

describe('isIOSVersionBeforeOrEqual18', () => {
  it('returns true for iOS 17', () => {
    expect(isIOSVersionBeforeOrEqual18(IPHONE_IOS_17_UA, 5)).toBe(true)
  })

  it('returns true for iOS 17 on Chrome iOS', () => {
    expect(isIOSVersionBeforeOrEqual18(IPHONE_CHROME_IOS_17_UA, 5)).toBe(true)
  })

  it('returns true for iPadOS 17 in desktop mode', () => {
    expect(isIOSVersionBeforeOrEqual18(IPADOS_DESKTOP_17_UA, 5)).toBe(true)
  })

  it('returns true for iOS 18.0', () => {
    expect(isIOSVersionBeforeOrEqual18(IPHONE_IOS_18_UA, 5)).toBe(true)
  })

  it('returns true for iOS 18.1', () => {
    expect(isIOSVersionBeforeOrEqual18(IPHONE_IOS_18_1_UA, 5)).toBe(true)
  })

  it('returns true for iPadOS 18 in desktop mode', () => {
    expect(isIOSVersionBeforeOrEqual18(IPADOS_DESKTOP_18_UA, 5)).toBe(true)
  })

  it('returns false for iOS 19.0', () => {
    expect(isIOSVersionBeforeOrEqual18(IPHONE_IOS_19_UA, 5)).toBe(false)
  })

  it('returns false for iPadOS 19 in desktop mode', () => {
    expect(isIOSVersionBeforeOrEqual18(IPADOS_DESKTOP_19_UA, 5)).toBe(false)
  })

  it('returns false for a macOS desktop user agent', () => {
    expect(isIOSVersionBeforeOrEqual18(MACOS_SAFARI_UA, 0)).toBe(false)
  })

  it('returns false for an Android user agent', () => {
    expect(isIOSVersionBeforeOrEqual18(ANDROID_UA, 5)).toBe(false)
  })

  it('returns false when the version is missing', () => {
    const webviewUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'

    expect(isIOSVersionBeforeOrEqual18(webviewUa, 5)).toBe(false)
  })
})
