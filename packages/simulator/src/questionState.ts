import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionKind } from './getQuestionKind.ts'
import type { Situation } from './types.ts'

export type StateKind = Exclude<QuestionKind, 'notQuestion'>

interface StateShapes {
  boolean: { value: boolean | undefined }
  number: { value: number | undefined }
  /** The choice's value, as the model lists it (a name or a number). */
  choices: { value: string | number | undefined }
  selectMosaic: { none: boolean; parts: Partial<Record<DottedName, boolean>> }
  /** A part left out counts as zero. */
  numberMosaic: { none: boolean; parts: Partial<Record<DottedName, number>> }
}

/** The form state of one question, in the test's own terms. */
export type QuestionState<K extends StateKind = StateKind> = {
  [P in K]: { kind: P } & StateShapes[P]
}[K]

export type MosaicKind = 'selectMosaic' | 'numberMosaic'

const ouiNonToBoolean = (value: unknown): unknown =>
  value === 'oui' ? true : value === 'non' ? false : value

const quoted = (choice: string) =>
  choice.startsWith("'") ? choice : `'${choice}'`

const unquoted = (choice: string) =>
  choice.startsWith("'") ? choice.slice(1, -1) : choice

/** Whether the state holds an answer at all. */
export function hasAnswer(state: QuestionState): boolean {
  if (state.kind === 'selectMosaic' || state.kind === 'numberMosaic') {
    return state.none || Object.values(state.parts).some((v) => v !== undefined)
  }
  return state.value !== undefined
}

/**
 * Editing one mosaic part. The first touch gives the other parts their
 * explicit no/zero, so controlled inputs show it at once; the last yes
 * unchecked empties the mosaic.
 */
export function setPart(
  kind: MosaicKind,
  state: QuestionState,
  children: DottedName[],
  part: DottedName,
  value: boolean | number | undefined
): QuestionState {
  const current =
    state.kind === 'selectMosaic' || state.kind === 'numberMosaic'
      ? state
      : undefined
  const parts: Partial<Record<DottedName, boolean | number>> = {
    ...current?.parts,
  }
  if (children.every((child) => parts[child] === undefined)) {
    for (const child of children) {
      parts[child] = kind === 'selectMosaic' ? false : 0
    }
  }
  parts[part] = value as boolean | number
  const emptied =
    kind === 'selectMosaic'
      ? value === false && children.every((child) => parts[child] === false)
      : children.every((child) => parts[child] === undefined)
  if (emptied) {
    return {
      kind,
      none: false,
      parts: Object.fromEntries(children.map((child) => [child, undefined])),
    } as QuestionState
  }
  const none = children.some((child) => !!parts[child])
    ? false
    : (current?.none ?? false)
  return { kind, none, parts } as QuestionState
}

export function setNone(kind: MosaicKind, selected: boolean): QuestionState {
  return { kind, none: selected, parts: {} } as QuestionState
}

/** The situation a state writes; a mosaic writes every one of its parts. */
export function stateToSituation(
  question: DottedName,
  state: QuestionState,
  parts: DottedName[] = []
): Situation {
  switch (state.kind) {
    case 'boolean':
      return {
        [question]:
          state.value === undefined ? undefined : state.value ? 'oui' : 'non',
      }
    case 'number':
      return { [question]: state.value }
    case 'choices':
      return {
        [question]:
          state.value === undefined
            ? undefined
            : typeof state.value === 'number'
              ? state.value
              : quoted(state.value),
      }
    case 'selectMosaic':
      return Object.fromEntries(
        parts.map((part) => [
          part,
          !state.none && state.parts[part] === true ? 'oui' : 'non',
        ])
      )
    case 'numberMosaic':
      return Object.fromEntries(
        parts.map((part) => [part, state.none ? 0 : (state.parts[part] ?? 0)])
      )
  }
}

/** The situation that withdraws a question's answer: its rules leave it. */
export function clearedSituation(
  question: DottedName,
  kind: StateKind,
  parts: DottedName[] = []
): Partial<Record<DottedName, undefined>> {
  if (kind === 'selectMosaic' || kind === 'numberMosaic') {
    return Object.fromEntries(parts.map((part) => [part, undefined]))
  }
  return { [question]: undefined }
}

/** The committed answer read back as form state: the base the next edit builds on. */
export function stateFromSituation(
  kind: StateKind,
  situation: Situation,
  question: DottedName,
  children: DottedName[]
): QuestionState {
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
    case 'selectMosaic':
    case 'numberMosaic': {
      const parts = Object.fromEntries(
        children.map((child) => [
          child,
          situation[child] === null
            ? undefined
            : ouiNonToBoolean(situation[child]),
        ])
      )
      const none = children.every((child) => {
        const part = ouiNonToBoolean(situation[child])
        return part === false || part === 0
      })
      return { kind, none, parts } as QuestionState
    }
  }
}
