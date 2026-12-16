import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { hasAnswer, type Answer } from '../simulator/answers/answer.ts'
import { getOutOfBoundsQuestions } from '../simulator/questions/bounds.ts'
import type { Question } from '../simulator/questions/getQuestion.ts'
import type { AnswerDraft } from './createAnswerEditor.ts'
import { setChild, setNone } from './editMosaic.ts'

interface SelectMosaicChildView {
  kind: 'selectMosaic'
  dottedName: DottedName
  value: boolean | undefined
  onChange: (value: boolean) => void
}

interface NumberMosaicChildView {
  kind: 'numberMosaic'
  dottedName: DottedName
  value: number | undefined
  onChange: (value: number | undefined) => void
}

/** One child of a mosaic question, with its current value and typed change handler. */
export type MosaicChildView = SelectMosaicChildView | NumberMosaicChildView

type SingleValueDraftView<K extends 'boolean' | 'number' | 'choices', V> = {
  kind: K
  value: V
  onChange: (value: V) => void
}

/** Typed answer value, live bounds, and write handlers for a question, discriminated by `kind`. */
export type AnswerDraftView = (
  | SingleValueDraftView<'boolean', boolean | undefined>
  | SingleValueDraftView<'number', number | undefined>
  | SingleValueDraftView<'choices', string | undefined>
  | {
      kind: 'selectMosaic'
      none: boolean
      noneOption: Question['noneOption']
      children: SelectMosaicChildView[]
      onNoneChange: (selected: boolean) => void
    }
  | {
      kind: 'numberMosaic'
      none: boolean
      noneOption: Question['noneOption']
      children: NumberMosaicChildView[]
      onNoneChange: (selected: boolean) => void
    }
) & {
  outOfBoundsQuestions: DottedName[]
  /** Whether the displayed answer holds a value. */
  hasAnswer: boolean
}

/** Build the typed edit view for one question, overlaying its staged draft when present. */
export function getAnswerDraftView(
  question: Question,
  draft: AnswerDraft | undefined,
  onChange: (answer: Answer, delayMs?: number) => void
): AnswerDraftView | undefined {
  if (!question.kind || question.kind === 'notQuestion') return undefined
  const staged =
    draft?.dottedName === question.dottedName ? draft.answer : undefined
  const answer = staged ?? question.answer
  if (!answer) return undefined

  const outOfBoundsQuestions = staged
    ? getOutOfBoundsQuestions({
        getBounds: (dottedName) =>
          dottedName === question.dottedName
            ? question
            : (question.mosaicChildrenBounds[dottedName] ?? question),
        dottedName: question.dottedName,
        answer: staged,
        mosaicChildren: question.mosaicChildren,
      })
    : question.outOfBoundsQuestions

  const answerHasValue = hasAnswer(answer)
  const mosaicChildren = question.mosaicChildren

  switch (answer.kind) {
    case 'boolean':
      return {
        kind: 'boolean',
        value: answer.value,
        onChange: (value) => onChange({ kind: 'boolean', value }),
        outOfBoundsQuestions,
        hasAnswer: answerHasValue,
      }
    case 'number':
      return {
        kind: 'number',
        value: answer.value,
        onChange: (value) => onChange({ kind: 'number', value }),
        outOfBoundsQuestions,
        hasAnswer: answerHasValue,
      }
    case 'choices':
      return {
        kind: 'choices',
        value: answer.value,
        onChange: (value) => onChange({ kind: 'choices', value }),
        outOfBoundsQuestions,
        hasAnswer: answerHasValue,
      }
    case 'selectMosaic':
      return {
        kind: 'selectMosaic',
        none: answer.none,
        noneOption: question.noneOption,
        children: mosaicChildren.map((dottedName) => ({
          kind: 'selectMosaic',
          dottedName,
          value: answer.children[dottedName],
          onChange: (value) =>
            onChange(setChild(answer, mosaicChildren, dottedName, value)),
        })),
        onNoneChange: (selected) => onChange(setNone('selectMosaic', selected)),
        outOfBoundsQuestions,
        hasAnswer: answerHasValue,
      }
    case 'numberMosaic':
      return {
        kind: 'numberMosaic',
        none: answer.none,
        noneOption: question.noneOption,
        children: mosaicChildren.map((dottedName) => ({
          kind: 'numberMosaic',
          dottedName,
          value: answer.children[dottedName],
          onChange: (value) =>
            onChange(setChild(answer, mosaicChildren, dottedName, value)),
        })),
        onNoneChange: (selected) =>
          onChange(setNone('numberMosaic', selected), 0),
        outOfBoundsQuestions,
        hasAnswer: answerHasValue,
      }
  }
}
