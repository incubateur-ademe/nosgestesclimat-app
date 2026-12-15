import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer, AnswerKind } from '../simulator/answers/answer.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import type { CommitScheduler } from './commitScheduler.ts'

/** A staged answer waiting to be committed. */
export interface AnswerDraft {
  /** Question the answer is staged for. */
  dottedName: DottedName
  /** Staged answer value. */
  answer: Answer
}

export interface AnswerEditorOptions {
  simulator: Simulator
  draft: AnswerDraft | undefined
  setDraft: (draft: AnswerDraft | undefined) => void
  scheduler: CommitScheduler
}

/** Delay (ms) before staged edits commit, so rapid typing does not write on every keystroke. */
function getCommitDelay(kind: AnswerKind): number {
  if (kind === 'number') return 300
  if (kind === 'numberMosaic') return 800
  return 0
}

/**
 * Layer a staged answer draft over a simulator's committed answers.
 *
 * @param options.simulator - Simulator drafts are committed to.
 * @param options.draft - Currently staged draft, or `undefined`.
 * @param options.setDraft - Receives the next staged draft.
 * @param options.scheduler - Debounces staged commits.
 */
export function createAnswerEditor(options: AnswerEditorOptions) {
  const { simulator, draft: initialDraft, setDraft, scheduler } = options
  let draft = initialDraft

  const writeDraft = (nextDraft: AnswerDraft | undefined) => {
    draft = nextDraft
    setDraft(nextDraft)
  }

  const dropDraft = (dottedName: DottedName) => {
    if (draft?.dottedName !== dottedName) return
    scheduler.cancel()
    writeDraft(undefined)
  }

  return {
    /** Currently staged answer draft, if any. */
    get draft(): AnswerDraft | undefined {
      return draft
    },
    /** Stage `answer` for one question and schedule its commit. */
    edit: (
      name: DottedName,
      answer: Answer,
      delayMs = getCommitDelay(answer.kind)
    ) => {
      writeDraft({ dottedName: name, answer })
      scheduler.schedule(delayMs, () => {
        dropDraft(name)
        simulator.answerQuestion(name, answer)
      })
    },
    /** Commit the staged draft now, if any. */
    commit: (options?: { fold?: boolean }) => {
      if (!draft) return
      const { dottedName, answer } = draft
      scheduler.cancel()
      writeDraft(undefined)
      simulator.answerQuestion(dottedName, answer, options)
    },
    /** Run the scheduler's pending commit immediately, if any. */
    flush: () => {
      scheduler.flush()
    },
    /** Commit an explicit answer, dropping any staged draft for the same question. */
    writeAnswer: (
      name: DottedName,
      answer: Answer,
      options?: { fold?: boolean }
    ) => {
      dropDraft(name)
      simulator.answerQuestion(name, answer, options)
    },
    /** Apply a named suggestion, dropping any staged draft for the same question. */
    applySuggestion: (name: DottedName, label: string) => {
      dropDraft(name)
      simulator.applySuggestion(name, label)
    },
  }
}

export type AnswerEditor = ReturnType<typeof createAnswerEditor>
