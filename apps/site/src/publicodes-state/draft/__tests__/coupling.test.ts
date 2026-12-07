import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { setNone, setPart } from '../coupling'

const A = 'mosaic . a' as DottedName
const B = 'mosaic . b' as DottedName
const children = [A, B]

describe('setPart', () => {
  it('gives the other parts their explicit zero on the first touch', () => {
    const draft = setPart('numberMosaic', undefined, children, A, 3)
    expect(draft).toEqual({
      kind: 'numberMosaic',
      none: false,
      parts: { [A]: 3, [B]: 0 },
    })
  })

  it('gives the other parts their explicit no on the first touch of a selection', () => {
    const draft = setPart('selectMosaic', undefined, children, A, true)
    expect(draft).toEqual({
      kind: 'selectMosaic',
      none: false,
      parts: { [A]: true, [B]: false },
    })
  })

  it('empties the mosaic when the last yes is unchecked', () => {
    const one = setPart('selectMosaic', undefined, children, A, true)
    expect(setPart('selectMosaic', one, children, A, false)).toBe('clear')
  })

  it('empties a number mosaic when every part is left empty', () => {
    const one = setPart('numberMosaic', undefined, children, A, 3)
    const two = setPart('numberMosaic', one, children, B, undefined)
    expect(setPart('numberMosaic', two, children, A, undefined)).toBe('clear')
  })

  it('clears the none option as soon as a part is set', () => {
    const none = setNone('selectMosaic', true)
    const draft = setPart('selectMosaic', none, children, A, true)
    expect(
      draft !== 'clear' && draft.kind === 'selectMosaic' && draft.none
    ).toBe(false)
  })
})

describe('setNone', () => {
  it('selecting none answers none; unselecting withdraws', () => {
    expect(setNone('numberMosaic', true)).toEqual({
      kind: 'numberMosaic',
      none: true,
      parts: {},
    })
    expect(setNone('numberMosaic', false)).toBe('clear')
  })
})
