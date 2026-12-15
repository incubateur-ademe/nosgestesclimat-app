import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer, AnswerKind } from '../simulator/answers/answer.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import { getOutOfBoundsQuestions } from '../simulator/questions/bounds.ts'
import type { Question } from '../simulator/questions/getQuestion.ts'
import type { CommitScheduler } from './commitScheduler.ts'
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
}

export interface AnswerDraft {
  dottedName: DottedName
  answer: Answer
}

export interface AnswerDraftsOptions {
  simulator: Simulator
  draft: AnswerDraft | undefined
  setDraft: (draft: AnswerDraft | undefined) => void
  scheduler?: CommitScheduler
}

/** Delay (ms) before staged edits commit, so rapid typing does not write on every keystroke. */
function getCommitDelay(kind: AnswerKind): number {
  if (kind === 'number') return 300
  if (kind === 'numberMosaic') return 800
  return 0
}

function buildAnswerDraftView(
  answer: Answer,
  question: Question,
  outOfBoundsQuestions: DottedName[],
  onChange: (value: Answer, delayMs?: number) => void
): AnswerDraftView {
  const mosaicChildren = question.mosaicChildren

  switch (answer.kind) {
    case 'boolean':
      return {
        kind: 'boolean',
        value: answer.value,
        onChange: (value) => onChange({ kind: 'boolean', value }),
        outOfBoundsQuestions,
      }
    case 'number':
      return {
        kind: 'number',
        value: answer.value,
        onChange: (value) => onChange({ kind: 'number', value }),
        outOfBoundsQuestions,
      }
    case 'choices':
      return {
        kind: 'choices',
        value: answer.value,
        onChange: (value) => onChange({ kind: 'choices', value }),
        outOfBoundsQuestions,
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
      }
  }
}

/** Layer staged question drafts and typed write views over a simulator. */
export function createAnswerDrafts({
  simulator,
  draft: initialDraft,
  setDraft,
  scheduler,
}: AnswerDraftsOptions) {
  let draft = initialDraft

  const writeDraft = (nextDraft: AnswerDraft | undefined) => {
    draft = nextDraft
    setDraft(nextDraft)
  }

  const dropDraft = (dottedName: DottedName) => {
    if (draft?.dottedName !== dottedName) return
    scheduler?.cancel()
    writeDraft(undefined)
  }

  const stageDraft = (dottedName: DottedName, answer: Answer) => {
    writeDraft({ dottedName, answer })
  }

  return {
    get draft(): AnswerDraft | undefined {
      return draft
    },
    getAnswerDraft: (name: DottedName): AnswerDraftView | undefined => {
      const question = simulator.getQuestion(name)
      if (!question.kind || question.kind === 'notQuestion') return undefined
      const staged = draft?.dottedName === name ? draft.answer : undefined
      const answer = staged ?? question.answer
      if (!answer) return undefined

      const outOfBoundsQuestions = staged
        ? getOutOfBoundsQuestions({
            getBounds: (dottedName) => simulator.getQuestion(dottedName),
            dottedName: name,
            answer: staged,
            mosaicChildren: question.mosaicChildren,
          })
        : question.outOfBoundsQuestions

      const onChange = (
        nextAnswer: Answer,
        delayMs = getCommitDelay(nextAnswer.kind)
      ) => {
        const commit = () => {
          dropDraft(name)
          simulator.answerQuestion(name, nextAnswer)
        }
        if (!scheduler) {
          commit()
          return
        }
        stageDraft(name, nextAnswer)
        scheduler.schedule(delayMs, commit)
      }

      return buildAnswerDraftView(
        answer,
        question,
        outOfBoundsQuestions,
        onChange
      )
    },
    flushDraft: () => {
      scheduler?.flush()
    },
    commitDraft: (options?: { fold?: boolean }) => {
      if (!draft) return
      const { dottedName, answer } = draft
      scheduler?.cancel()
      writeDraft(undefined)
      simulator.answerQuestion(dottedName, answer, options)
    },
    commitAnswer: (
      name: DottedName,
      answer: Answer,
      options?: { fold?: boolean }
    ) => {
      dropDraft(name)
      simulator.answerQuestion(name, answer, options)
    },
    applySuggestion: (name: DottedName, label: string) => {
      dropDraft(name)
      simulator.applySuggestion(name, label)
    },
  }
}

export type AnswerDrafts = ReturnType<typeof createAnswerDrafts>
