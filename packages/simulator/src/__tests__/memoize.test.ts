import { describe, expect, it, vi } from 'vitest'
import { memoize } from '../memoize.ts'

describe('memoize', () => {
  it('reuses results for identical object and primitive keys', () => {
    const compute = vi.fn((model: object, name: string) => ({ model, name }))
    const memoized = memoize(compute)
    const model = {}

    const first = memoized(model, 'surface')
    expect(memoized(model, 'surface')).toBe(first)
    expect(compute).toHaveBeenCalledTimes(1)

    const otherName = memoized(model, 'other')
    expect(otherName).not.toBe(first)
    const otherModel = memoized({}, 'surface')
    expect(otherModel).not.toBe(first)
    expect(compute).toHaveBeenCalledTimes(3)
  })

  it('keeps independent branches for each key position', () => {
    const compute = vi.fn((a: object, b: object, c: string) => ({ a, b, c }))
    const memoized = memoize(compute)
    const a = {}
    const b = {}
    const otherB = {}

    const first = memoized(a, b, 'x')
    expect(memoized(a, b, 'x')).toBe(first)
    expect(memoized(a, otherB, 'x')).not.toBe(first)
    expect(memoized(otherB, a, 'x')).not.toBe(first)
    expect(compute).toHaveBeenCalledTimes(3)
  })

  it('caches undefined results', () => {
    const compute = vi.fn((_key: object): number | undefined => undefined)
    const memoized = memoize(compute)
    const key = {}

    expect(memoized(key)).toBeUndefined()
    expect(memoized(key)).toBeUndefined()
    expect(compute).toHaveBeenCalledTimes(1)
  })
})
