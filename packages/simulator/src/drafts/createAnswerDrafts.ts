import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '../simulator/answers/answer.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import { getOutOfBoundsQuestions } from '../simulator/rule/bounds.ts'
import {
  getQuestionView,
  type CommitScheduler,
  type QuestionView,
} from './getQuestionView.ts'

export type AnswerDraftMap = Partial<Record<DottedName, Answer>>

export interface AnswerDraftsOptions {
  simulator: Simulator
  drafts?: AnswerDraftMap
  setDrafts?: (updater: (prev: AnswerDraftMap) => AnswerDraftMap) => void
}

/** Layer staged question drafts and typed write views over a simulator. */
export function createAnswerDrafts({
  simulator,
  drafts: initialDrafts,
  setDrafts: externalSetDrafts,
}: AnswerDraftsOptions) {
  let drafts: AnswerDraftMap = initialDrafts ?? {}

  const updateDrafts = (updater: (prev: AnswerDraftMap) => AnswerDraftMap) => {
    drafts = updater(drafts)
    externalSetDrafts?.(updater)
  }

  const dropDraft = (name: DottedName) => {
    updateDrafts((prev) => {
      if (!(name in prev)) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const setDraft = (name: DottedName, answer: Answer) => {
    updateDrafts((prev) => ({ ...prev, [name]: answer }))
  }

  const answerQuestion = (
    name: DottedName,
    answer: Answer,
    options?: { fold?: boolean }
  ) => {
    dropDraft(name)
    simulator.answerQuestion(name, answer, options)
  }

  const applySuggestion = (name: DottedName, label: string) => {
    dropDraft(name)
    simulator.applySuggestion(name, label)
  }

  const clearAnswer = (name: DottedName) => {
    dropDraft(name)
    simulator.clearAnswer(name)
  }

  const commitDraft = (name: DottedName, options?: { fold?: boolean }) => {
    const draft = drafts[name]
    if (!draft) return
    dropDraft(name)
    simulator.answerQuestion(name, draft, options)
  }

  const getQuestion = (
    name: DottedName,
    commitScheduler?: CommitScheduler
  ): QuestionView => {
    const baseProjection = simulator.getRule(name)
    const draft = drafts[name]
    const projection =
      draft && baseProjection.kind && baseProjection.kind !== 'notQuestion'
        ? {
            ...baseProjection,
            answer: draft,
            outOfBoundsQuestions: getOutOfBoundsQuestions({
              getBounds: (dottedName) =>
                dottedName === name
                  ? baseProjection
                  : simulator.getRule(dottedName),
              dottedName: name,
              answer: draft,
              mosaicChildren: baseProjection.mosaicChildren,
            }),
          }
        : baseProjection

    return getQuestionView(
      projection,
      {
        stage: (answer) => setDraft(name, answer),
        commit: (answer) => answerQuestion(name, answer),
        clear: () => clearAnswer(name),
      },
      commitScheduler
    )
  }

  return {
    get drafts(): AnswerDraftMap {
      return drafts
    },
    getQuestion,
    commitDraft,
    answerQuestion,
    applySuggestion,
    clearAnswer,
  }
}

export type AnswerDrafts = ReturnType<typeof createAnswerDrafts>
