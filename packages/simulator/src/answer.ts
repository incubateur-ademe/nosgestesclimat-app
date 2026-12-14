import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionKind } from './getQuestionKind.ts'
import type { Situation } from './types.ts'

export type AnswerKind = Exclude<QuestionKind, 'notQuestion'>

interface AnswerShapes {
  boolean: { value: boolean }
  number: { value: number }
  /** The choice's name, as the model lists it. */
  choices: { value: string }
  selectMosaic: { none: true } | { selected: DottedName[] }
  /** A part left out counts as zero. */
  numberMosaic: { none: true } | { values: Partial<Record<DottedName, number>> }
}

/** What a person gives to a question, in the test's own terms. */
export type Answer<K extends AnswerKind = AnswerKind> = {
  [P in K]: { kind: P } & AnswerShapes[P]
}[K]

const quoted = (choice: string) =>
  choice.startsWith("'") ? choice : `'${choice}'`

/**
 * The situation an answer writes. A mosaic writes its parts, every one of
 * them: `parts` are its children, in full.
 */
export function answerToSituation(
  question: DottedName,
  answer: Answer,
  parts: DottedName[] = []
): Situation {
  switch (answer.kind) {
    case 'boolean':
      return { [question]: answer.value ? 'oui' : 'non' }
    case 'number':
      return { [question]: answer.value }
    case 'choices':
      return { [question]: quoted(answer.value) }
    case 'selectMosaic':
      return Object.fromEntries(
        parts.map((part) => [
          part,
          'selected' in answer && answer.selected.includes(part)
            ? 'oui'
            : 'non',
        ])
      )
    case 'numberMosaic':
      return Object.fromEntries(
        parts.map((part) => [
          part,
          'values' in answer ? (answer.values[part] ?? 0) : 0,
        ])
      )
  }
}

/** The situation that withdraws a question's answer: its rules leave it. */
export function clearedSituation(
  question: DottedName,
  kind: AnswerKind,
  parts: DottedName[] = []
): Partial<Record<DottedName, undefined>> {
  if (kind === 'selectMosaic' || kind === 'numberMosaic') {
    return Object.fromEntries(parts.map((part) => [part, undefined]))
  }
  return { [question]: undefined }
}
