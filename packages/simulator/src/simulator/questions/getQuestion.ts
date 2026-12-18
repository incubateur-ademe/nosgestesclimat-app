import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import { memoize } from '../../memoize.ts'
import type { SimulatorModel } from '../../model/createModel.ts'
import { getDisplayedMosaicChildren } from '../../model/mosaicChildren.ts'
import { toNumericValue } from '../../model/safeEvaluate.ts'
import { CARBONE, type Situation } from '../../types.ts'
import { answerFromSituation } from '../answers/answer.ts'
import { getOutOfBoundsQuestions } from './bounds.ts'
import { getChoices } from './getChoices.ts'
import { getDisplayValue } from './getDisplayValue.ts'
import { getNotifications } from './getNotifications.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import { isMissing } from './isMissing.ts'

interface Props {
  model: SimulatorModel
  dottedName: DottedName
  situation: Situation
  foldedSteps: DottedName[]
}

function computeQuestion(
  model: SimulatorModel,
  situation: Situation,
  foldedSteps: DottedName[],
  dottedName: DottedName
) {
  const exists = model.hasRule(dottedName)
  const rule = model.getRule(dottedName)
  const evaluation = model.evaluate(dottedName, CARBONE)
  const value = evaluation?.nodeValue as NodeValue
  const numericValue = toNumericValue(evaluation?.nodeValue)
  const kind = getQuestionKind({
    dottedName,
    rule: exists ? rule : undefined,
    evaluation,
  })
  const mosaicChildren = getDisplayedMosaicChildren({
    mosaic: dottedName,
    mosaicChildren: rule.mosaic?.children ?? [],
    safeEvaluate: model.evaluate,
  })
  const mosaicChildrenBounds: Partial<
    Record<DottedName, { floor: number; ceiling: number }>
  > =
    kind === 'numberMosaic'
      ? (Object.fromEntries(
          mosaicChildren.map((child) => {
            const { floor, ceiling } = model.getRule(child)
            return [child, { floor, ceiling }]
          })
        ) as Partial<Record<DottedName, { floor: number; ceiling: number }>>)
      : {}
  const { activeNotifications } = getNotifications({
    dottedName,
    everyNotifications: model.everyNotifications,
    safeEvaluate: model.evaluate,
  })
  const noneOption = rule.mosaic?.noneOption
  const choices = getChoices({
    dottedName,
    kind,
    engine: model.engine,
    safeEvaluate: model.evaluate,
  })
  const missing = isMissing({
    dottedName,
    situation,
    mosaicChildren,
  })
  const isFolded = foldedSteps.includes(dottedName)
  const displayValue = getDisplayValue({ value, kind })
  const answer =
    kind && kind !== 'notQuestion'
      ? answerFromSituation(kind, situation, dottedName, mosaicChildren)
      : undefined
  const outOfBoundsQuestions = getOutOfBoundsQuestions({
    getBounds: (name) =>
      name === dottedName ? rule : (mosaicChildrenBounds[name] ?? rule),
    dottedName,
    answer,
    mosaicChildren,
  })

  return {
    dottedName,
    ...rule,
    value,
    numericValue,
    /** `'notQuestion'` when the rule is not a question. */
    kind,
    activeNotifications,
    choices,
    mosaicChildren,
    /** The mosaic's none option label kind; undefined for a non-mosaic. */
    noneOption,
    displayValue,
    /** Bounds per mosaic child, used to validate live drafts. */
    mosaicChildrenBounds,
    isMissing: missing,
    /** True when in `foldedSteps`, answered or not. */
    isFolded,
    /** Committed answer for this question. */
    answer,
    /** This question (or mosaic children) whose current numeric value is outside bounds. */
    outOfBoundsQuestions,
  }
}

export type Question = ReturnType<typeof computeQuestion>

const memoizedQuestion = memoize(computeQuestion)

/** Committed question state and form metadata for one rule. */
export function getQuestion(props: Props): Question {
  return memoizedQuestion(
    props.model,
    props.situation,
    props.foldedSteps,
    props.dottedName
  )
}
