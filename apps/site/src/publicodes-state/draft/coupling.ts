import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '@nosgestesclimat/simulator'
import type { Draft } from './store'

type MosaicKind = 'selectMosaic' | 'numberMosaic'
type Mosaic = Extract<Answer, { kind: MosaicKind }>
type PartValue = boolean | number | undefined

const isMosaic = (draft: Draft | undefined): draft is Mosaic =>
  draft !== undefined &&
  draft !== 'clear' &&
  (draft.kind === 'selectMosaic' || draft.kind === 'numberMosaic')

/**
 * Editing one part. The first touch gives the other parts their explicit
 * no/zero, so the controlled inputs show it at once; the last yes unchecked
 * empties the mosaic.
 */
export function setPart(
  kind: MosaicKind,
  draft: Draft | undefined,
  children: DottedName[],
  part: DottedName,
  value: PartValue
): Draft {
  const current = isMosaic(draft) ? draft : undefined
  const parts: Partial<Record<DottedName, PartValue>> = { ...current?.parts }
  if (children.every((child) => parts[child] === undefined)) {
    for (const child of children) {
      parts[child] = kind === 'selectMosaic' ? false : 0
    }
  }
  parts[part] = value
  const emptied =
    kind === 'selectMosaic'
      ? value === false && children.every((child) => parts[child] === false)
      : children.every((child) => parts[child] === undefined)
  if (emptied) return 'clear'
  const none = children.some((child) => !!parts[child])
    ? false
    : (current?.none ?? false)
  return { kind, none, parts } as Mosaic
}

export function setNone(kind: MosaicKind, selected: boolean): Draft {
  return selected ? ({ kind, none: true, parts: {} }) : 'clear'
}
