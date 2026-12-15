import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '../simulator/answers/answer.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import {
  getAnswerDraftView,
  type AnswerDraftView,
  type CommitScheduler,
} from './getAnswerDraftView.ts'

export type AnswerDraftMap = Partial<Record<DottedName, Answer>>

export interface AnswerDraftsOptions {
  simulator: Simulator
  drafts: AnswerDraftMap
  setDrafts: (drafts: AnswerDraftMap) => void
}

/** Layer staged question drafts and typed write views over a simulator. */
export function createAnswerDrafts({
  simulator,
  drafts: initialDrafts,
  setDrafts,
}: AnswerDraftsOptions) {
  let drafts = initialDrafts

  const writeDrafts = (nextDrafts: AnswerDraftMap) => {
    drafts = nextDrafts
    setDrafts(nextDrafts)
  }

  const dropDraft = (name: DottedName) => {
    if (!(name in drafts)) return
    const nextDrafts = { ...drafts }
    delete nextDrafts[name]
    writeDrafts(nextDrafts)
  }

  const setDraft = (name: DottedName, answer: Answer) => {
    writeDrafts({ ...drafts, [name]: answer })
  }

  return {
    get drafts(): AnswerDraftMap {
      return drafts
    },
    getAnswerDraft: (
      name: DottedName,
      commitScheduler?: CommitScheduler
    ): AnswerDraftView | undefined =>
      getAnswerDraftView({
        simulator,
        name,
        draft: drafts[name],
        actions: {
          stage: (answer) => setDraft(name, answer),
          commit: (answer) => {
            dropDraft(name)
            simulator.answerQuestion(name, answer)
          },
        },
        commitScheduler,
      }),
    commitDraft: (name: DottedName, options?: { fold?: boolean }) => {
      const draft = drafts[name]
      if (!draft) return
      dropDraft(name)
      simulator.answerQuestion(name, draft, options)
    },
    answerQuestion: (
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
    clearAnswer: (name: DottedName) => {
      dropDraft(name)
      simulator.clearAnswer(name)
    },
  }
}

export type AnswerDrafts = ReturnType<typeof createAnswerDrafts>
