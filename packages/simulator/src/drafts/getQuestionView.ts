import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { toTestCategory, type TestCategory } from '../model/categories.ts'
import type { Answer, MosaicKind } from '../simulator/answers/answer.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import { getOutOfBoundsQuestions } from '../simulator/rule/bounds.ts'
import type { QuestionKind } from '../simulator/rule/getQuestionKind.ts'
import type { RuleProjection } from '../simulator/rule/getRuleProjection.ts'
import { setChild, setNone } from './editMosaic.ts'

/** Delay (ms) before staged edits commit, so rapid typing does not write on every keystroke. */
function getCommitDelay(kind: QuestionKind | undefined): number {
  if (kind === 'number') return 300
  if (kind === 'numberMosaic') return 800
  return 0
}

export interface CommitScheduler {
  schedule: (delayMs: number) => void
  cancel: () => void
}

interface MosaicChildShapes {
  selectMosaic: {
    value: boolean | undefined
    onChange: (value: boolean) => void
  }
  numberMosaic: {
    value: number | undefined
    onChange: (value: number | undefined) => void
  }
}

/** One child of a mosaic question, with its current value and typed change handler. */
export type MosaicChildView<K extends MosaicKind = MosaicKind> = {
  [P in K]: { kind: P; dottedName: DottedName } & MosaicChildShapes[P]
}[K]

type RuleInfo = Omit<RuleProjection, 'kind' | 'answer' | 'category'>

interface CommonQuestion extends RuleInfo {
  category: TestCategory | null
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
      answer: string | undefined
      onChange: (value: string | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'selectMosaic'
      none: boolean
      children: MosaicChildView<'selectMosaic'>[]
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'numberMosaic'
      none: boolean
      children: MosaicChildView<'numberMosaic'>[]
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

interface GetQuestionViewOptions {
  simulator: Simulator
  name: DottedName
  draft?: Answer
  actions: QuestionActions
  commitScheduler?: CommitScheduler
}

/** Build the discriminated question view, overlaying any staged draft and its bounds. */
export function getQuestionView({
  simulator,
  name,
  draft,
  actions,
  commitScheduler,
}: GetQuestionViewOptions): QuestionView {
  const baseProjection = simulator.getRule(name)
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
  const { kind, answer, category, ...ruleInfo } = projection
  const { mosaicChildren } = ruleInfo
  const commitDelay = getCommitDelay(kind)

  const stageOrCommit = (value: Answer, delay = commitDelay) => {
    if (!commitScheduler) {
      actions.commit(value)
      return
    }
    actions.stage(value)
    commitScheduler.schedule(delay)
  }

  const clearAnswer = () => {
    commitScheduler?.cancel()
    actions.clear()
  }

  const common: CommonQuestion = {
    ...ruleInfo,
    category: toTestCategory(category),
    clearAnswer,
  }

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
        onChange: (value) => stageOrCommit({ kind: 'boolean', value }),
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
        onChange: (value) => stageOrCommit({ kind: 'choices', value }),
      }
    case 'selectMosaic':
      return {
        ...common,
        kind: 'selectMosaic',
        none: answer.none,
        children: mosaicChildren.map((dottedName) => ({
          kind: 'selectMosaic',
          dottedName,
          value: answer.children[dottedName],
          onChange: (value) =>
            stageOrCommit(setChild(answer, mosaicChildren, dottedName, value)),
        })),
        onNoneChange: (selected) =>
          stageOrCommit(setNone('selectMosaic', selected)),
      }
    case 'numberMosaic':
      return {
        ...common,
        kind: 'numberMosaic',
        none: answer.none,
        children: mosaicChildren.map((dottedName) => ({
          kind: 'numberMosaic',
          dottedName,
          value: answer.children[dottedName],
          onChange: (value) =>
            stageOrCommit(setChild(answer, mosaicChildren, dottedName, value)),
        })),
        onNoneChange: (selected) =>
          stageOrCommit(setNone('numberMosaic', selected), 0),
      }
  }
}
