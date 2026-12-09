import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  getCommitDelay,
  setChild,
  setNone,
  type Answer,
} from '../answers/answer.ts'
import type { RuleProjection } from './getRuleProjection.ts'

export interface CommitScheduler {
  schedule: (delayMs: number) => void
  cancel: () => void
}

type RuleInfo = Omit<RuleProjection, 'kind' | 'answer'>

interface CommonQuestion extends RuleInfo {
  clearAnswer: () => void
}

/** Everything a question UI needs: rule info plus typed answer and handlers for its kind. */
export type QuestionView =
  | (CommonQuestion & {
      kind: 'boolean'
      answer: boolean | undefined
      onChange: (value: boolean | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'number'
      answer: number | undefined
      onChange: (value: number | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'choices'
      answer: string | number | undefined
      onChange: (value: string | number | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'selectMosaic'
      none: boolean
      children: Partial<Record<DottedName, boolean>>
      onChildChange: (child: DottedName, value: boolean) => void
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'numberMosaic'
      none: boolean
      children: Partial<Record<DottedName, number>>
      onChildChange: (child: DottedName, value: number | undefined) => void
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'notQuestion' | undefined
    })

interface QuestionActions {
  stage: (answer: Answer) => void
  commit: (answer: Answer) => void
  clear: () => void
}

/** Build the discriminated question view and its typed write handlers from a rule projection. */
export function getQuestionView(
  projection: RuleProjection,
  actions: QuestionActions,
  commitScheduler?: CommitScheduler
): QuestionView {
  const { kind, answer, ...ruleInfo } = projection
  const { mosaicChildren } = ruleInfo
  const commitDelay = getCommitDelay(kind)

  const answerNow = (value: Answer) => {
    commitScheduler?.cancel()
    actions.commit(value)
  }

  const stageOrCommit = (value: Answer) => {
    if (!commitScheduler || commitDelay === 0) {
      actions.commit(value)
      return
    }
    actions.stage(value)
    commitScheduler.schedule(commitDelay)
  }

  const clearAnswer = () => {
    commitScheduler?.cancel()
    actions.clear()
  }

  const common: CommonQuestion = { ...ruleInfo, clearAnswer }

  if (!answer) {
    return {
      ...common,
      kind: kind === 'notQuestion' ? 'notQuestion' : undefined,
    }
  }

  switch (answer.kind) {
    case 'boolean':
      return {
        ...common,
        kind: 'boolean',
        answer: answer.value,
        onChange: (value) => answerNow({ kind: 'boolean', value }),
      }
    case 'number':
      return {
        ...common,
        kind: 'number',
        answer: answer.value,
        onChange: (value) => stageOrCommit({ kind: 'number', value }),
      }
    case 'choices':
      return {
        ...common,
        kind: 'choices',
        answer: answer.value,
        onChange: (value) => answerNow({ kind: 'choices', value }),
      }
    case 'selectMosaic':
      return {
        ...common,
        kind: 'selectMosaic',
        none: answer.none,
        children: answer.children,
        onChildChange: (child, value) =>
          answerNow(setChild(answer, mosaicChildren, child, value)),
        onNoneChange: (selected) =>
          answerNow(setNone('selectMosaic', selected)),
      }
    case 'numberMosaic':
      return {
        ...common,
        kind: 'numberMosaic',
        none: answer.none,
        children: answer.children,
        onChildChange: (child, value) =>
          stageOrCommit(setChild(answer, mosaicChildren, child, value)),
        onNoneChange: (selected) =>
          answerNow(setNone('numberMosaic', selected)),
      }
  }
}
