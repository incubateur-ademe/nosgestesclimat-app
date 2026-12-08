import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionKind } from '../question/getQuestionKind.ts'
import type { Situation } from '../types.ts'

export type AnswerKind = Exclude<QuestionKind, 'notQuestion'>

interface AnswerShapes {
  boolean: { value: boolean | undefined }
  number: { value: number | undefined }
  /** The choice's value, as the model lists it (a name or a number). */
  choices: { value: string | number | undefined }
  selectMosaic: {
    none: boolean
    children: Partial<Record<DottedName, boolean>>
  }
  /** A child left out counts as zero. */
  numberMosaic: {
    none: boolean
    children: Partial<Record<DottedName, number>>
  }
}

/** One question's answer, in the test's own terms. */
export type Answer<K extends AnswerKind = AnswerKind> = {
  [P in K]: { kind: P } & AnswerShapes[P]
}[K]

export type MosaicKind = 'selectMosaic' | 'numberMosaic'

const ouiNonToBoolean = (value: unknown): unknown =>
  value === 'oui' ? true : value === 'non' ? false : value

const quoted = (choice: string) =>
  choice.startsWith("'") ? choice : `'${choice}'`

const unquoted = (choice: string) =>
  choice.startsWith("'") ? choice.slice(1, -1) : choice

const emptyChildren = (mosaicChildren: DottedName[]) =>
  Object.fromEntries(mosaicChildren.map((child) => [child, undefined]))

/** Whether the answer holds any value. */
export function hasAnswer(answer: Answer): boolean {
  if (answer.kind === 'selectMosaic' || answer.kind === 'numberMosaic') {
    return (
      answer.none || Object.values(answer.children).some((v) => v !== undefined)
    )
  }
  return answer.value !== undefined
}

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

/** The situation an answer writes; a mosaic writes every one of its children. */
export function answerToSituation(
  question: DottedName,
  answer: Answer,
  mosaicChildren: DottedName[] = []
): Situation {
  if (!hasAnswer(answer)) {
    return clearedSituation(question, answer.kind, mosaicChildren)
  }
  switch (answer.kind) {
    case 'boolean':
      return { [question]: answer.value ? 'oui' : 'non' }
    case 'number':
      return { [question]: answer.value }
    case 'choices':
      return {
        [question]:
          typeof answer.value === 'number'
            ? answer.value
            : quoted(answer.value as string),
      }
    case 'selectMosaic':
      return Object.fromEntries(
        mosaicChildren.map((child) => [
          child,
          !answer.none && answer.children[child] === true ? 'oui' : 'non',
        ])
      )
    case 'numberMosaic':
      return Object.fromEntries(
        mosaicChildren.map((child) => [
          child,
          answer.none ? 0 : (answer.children[child] ?? 0),
        ])
      )
  }
}

/** The situation that withdraws a question's answer: its rules leave it. */
export function clearedSituation(
  question: DottedName,
  kind: AnswerKind,
  mosaicChildren: DottedName[] = []
): Partial<Record<DottedName, undefined>> {
  if (kind === 'selectMosaic' || kind === 'numberMosaic') {
    return emptyChildren(mosaicChildren)
  }
  return { [question]: undefined }
}

/** The committed answer read back from the situation: the base the next edit builds on. */
export function answerFromSituation(
  kind: AnswerKind,
  situation: Situation,
  question: DottedName,
  mosaicChildren: DottedName[]
): Answer {
  const value = situation[question]
  switch (kind) {
    case 'boolean': {
      const bool = ouiNonToBoolean(value)
      return { kind, value: typeof bool === 'boolean' ? bool : undefined }
    }
    case 'number':
      return { kind, value: typeof value === 'number' ? value : undefined }
    case 'choices':
      return {
        kind,
        value:
          typeof value === 'string'
            ? unquoted(value)
            : typeof value === 'number'
              ? value
              : undefined,
      }
    case 'selectMosaic': {
      const children: Partial<Record<DottedName, boolean>> = Object.fromEntries(
        mosaicChildren.map((child) => {
          const v = ouiNonToBoolean(situation[child])
          return [child, typeof v === 'boolean' ? v : undefined]
        })
      )
      const none =
        mosaicChildren.length > 0 &&
        mosaicChildren.every((child) => children[child] === false)
      return { kind, none, children }
    }
    case 'numberMosaic': {
      const children: Partial<Record<DottedName, number>> = Object.fromEntries(
        mosaicChildren.map((child) => {
          const v = situation[child]
          return [child, typeof v === 'number' ? v : undefined]
        })
      )
      const none =
        mosaicChildren.length > 0 &&
        mosaicChildren.every((child) => children[child] === 0)
      return { kind, none, children }
    }
  }
}
