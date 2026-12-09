import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  emptyChildren,
  type Answer,
  type MosaicKind,
} from '../simulator/answers/answer.ts'
import type { QuestionKind } from '../simulator/rule/getQuestionKind.ts'

/**
 * Edit one mosaic child: the first touch sets siblings to false/0, and unchecking
 * the last selected child empties the mosaic.
 */
export function setChild(
  answer: Answer<'selectMosaic'>,
  mosaicChildren: DottedName[],
  child: DottedName,
  value: boolean
): Answer<'selectMosaic'>
export function setChild(
  answer: Answer<'numberMosaic'>,
  mosaicChildren: DottedName[],
  child: DottedName,
  value: number | undefined
): Answer<'numberMosaic'>
export function setChild(
  answer: Answer<MosaicKind>,
  mosaicChildren: DottedName[],
  child: DottedName,
  value: boolean | number | undefined
): Answer<MosaicKind> {
  if (answer.kind === 'selectMosaic') {
    const children: Partial<Record<DottedName, boolean>> = {
      ...answer.children,
    }
    if (mosaicChildren.every((c) => children[c] === undefined)) {
      for (const c of mosaicChildren) children[c] = false
    }
    children[child] = value as boolean
    if (value === false && mosaicChildren.every((c) => children[c] === false)) {
      return {
        kind: 'selectMosaic',
        none: false,
        children: emptyChildren(mosaicChildren),
      }
    }
    const none = mosaicChildren.some((c) => children[c] === true)
      ? false
      : answer.none
    return { kind: 'selectMosaic', none, children }
  }

  const children: Partial<Record<DottedName, number>> = { ...answer.children }
  if (mosaicChildren.every((c) => children[c] === undefined)) {
    for (const c of mosaicChildren) children[c] = 0
  }
  children[child] = value as number | undefined
  if (mosaicChildren.every((c) => children[c] === undefined)) {
    return {
      kind: 'numberMosaic',
      none: false,
      children: emptyChildren(mosaicChildren),
    }
  }
  const none = mosaicChildren.some((c) => !!children[c]) ? false : answer.none
  return { kind: 'numberMosaic', none, children }
}

export function setNone<K extends MosaicKind>(
  kind: K,
  selected: boolean
): Answer<K> {
  return { kind, none: selected, children: {} } as Answer<K>
}

/** Delay (ms) before staged edits commit, so rapid typing does not write on every keystroke. */
export function getCommitDelay(kind: QuestionKind | undefined): number {
  if (kind === 'number') return 300
  if (kind === 'numberMosaic') return 800
  return 0
}
