import type {
  DottedName,
  MosaiqueNode,
} from '@incubateur-ademe/nosgestesclimat'
import type { Answer, MosaicKind } from '../simulator/answers/answer.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import { getOutOfBoundsQuestions } from '../simulator/rule/bounds.ts'
import type { QuestionKind } from '../simulator/rule/getQuestionKind.ts'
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

/** Typed answer value, live bounds, and write handlers for a question, discriminated by `kind`. */
export type AnswerView = (
  | {
      kind: 'boolean'
      value: boolean | undefined
      onChange: (value: boolean | undefined) => void
    }
  | {
      kind: 'number'
      value: number | undefined
      onChange: (value: number | undefined) => void
    }
  | {
      kind: 'choices'
      value: string | undefined
      onChange: (value: string | undefined) => void
    }
  | {
      kind: 'selectMosaic'
      none: boolean
      noneOption: MosaiqueNode['option aucun']
      children: MosaicChildView<'selectMosaic'>[]
      onNoneChange: (selected: boolean) => void
    }
  | {
      kind: 'numberMosaic'
      none: boolean
      noneOption: MosaiqueNode['option aucun']
      children: MosaicChildView<'numberMosaic'>[]
      onNoneChange: (selected: boolean) => void
    }
) & {
  outOfBoundsQuestions: DottedName[]
}

interface AnswerActions {
  stage: (answer: Answer) => void
  commit: (answer: Answer) => void
}

interface GetAnswerViewOptions {
  simulator: Simulator
  name: DottedName
  draft?: Answer
  actions: AnswerActions
  commitScheduler?: CommitScheduler
}

function buildAnswerView(
  answer: Answer,
  mosaicChildren: DottedName[],
  noneOption: MosaiqueNode['option aucun'],
  outOfBoundsQuestions: DottedName[],
  stageOrCommit: (value: Answer, delay?: number) => void
): AnswerView {
  switch (answer.kind) {
    case 'boolean':
      return {
        kind: 'boolean',
        value: answer.value,
        onChange: (value) => stageOrCommit({ kind: 'boolean', value }),
        outOfBoundsQuestions,
      }
    case 'number':
      return {
        kind: 'number',
        value: answer.value,
        onChange: (value) => stageOrCommit({ kind: 'number', value }),
        outOfBoundsQuestions,
      }
    case 'choices':
      return {
        kind: 'choices',
        value: answer.value,
        onChange: (value) => stageOrCommit({ kind: 'choices', value }),
        outOfBoundsQuestions,
      }
    case 'selectMosaic':
      return {
        kind: 'selectMosaic',
        none: answer.none,
        noneOption,
        children: mosaicChildren.map((dottedName) => ({
          kind: 'selectMosaic',
          dottedName,
          value: answer.children[dottedName],
          onChange: (value) =>
            stageOrCommit(setChild(answer, mosaicChildren, dottedName, value)),
        })),
        onNoneChange: (selected) =>
          stageOrCommit(setNone('selectMosaic', selected)),
        outOfBoundsQuestions,
      }
    case 'numberMosaic':
      return {
        kind: 'numberMosaic',
        none: answer.none,
        noneOption,
        children: mosaicChildren.map((dottedName) => ({
          kind: 'numberMosaic',
          dottedName,
          value: answer.children[dottedName],
          onChange: (value) =>
            stageOrCommit(setChild(answer, mosaicChildren, dottedName, value)),
        })),
        onNoneChange: (selected) =>
          stageOrCommit(setNone('numberMosaic', selected), 0),
        outOfBoundsQuestions,
      }
  }
}

/** Build the interactive answer view and live bounds, overlaying any staged draft. */
export function getAnswerView({
  simulator,
  name,
  draft,
  actions,
  commitScheduler,
}: GetAnswerViewOptions): AnswerView | undefined {
  const baseProjection = simulator.getQuestion(name)
  const hasDraft =
    draft !== undefined &&
    baseProjection.kind !== undefined &&
    baseProjection.kind !== 'notQuestion'
  const answer = hasDraft ? draft : baseProjection.answer
  if (!answer) return undefined

  const outOfBoundsQuestions = hasDraft
    ? getOutOfBoundsQuestions({
        getBounds: (dottedName) =>
          dottedName === name
            ? baseProjection
            : simulator.getQuestion(dottedName),
        dottedName: name,
        answer: draft,
        mosaicChildren: baseProjection.mosaicChildren,
      })
    : baseProjection.outOfBoundsQuestions

  const commitDelay = getCommitDelay(baseProjection.kind)

  const stageOrCommit = (value: Answer, delay = commitDelay) => {
    if (!commitScheduler) {
      actions.commit(value)
      return
    }
    actions.stage(value)
    commitScheduler.schedule(delay)
  }

  return buildAnswerView(
    answer,
    baseProjection.mosaicChildren,
    baseProjection.noneOption,
    outOfBoundsQuestions,
    stageOrCommit
  )
}
