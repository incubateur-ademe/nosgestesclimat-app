import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import { answerFromSituation, type Answer } from '../answers/answer.ts'
import type { SimulatorModel } from '../model/createModel.ts'
import { toNumericValue } from '../model/safeEvaluate.ts'
import {
  CARBONE,
  type Metric,
  type PublicodesValue,
  type Situation,
} from '../types.ts'
import { getOutOfBoundsQuestions } from './bounds.ts'
import { getChoices } from './getChoices.ts'
import { getDisplayValue } from './getDisplayValue.ts'
import { getMosaicChildren } from './getMosaicChildren.ts'
import { getNotifications } from './getNotifications.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import { getRuleContent } from './getRuleContent.ts'
import { isMissing } from './isMissing.ts'

interface Props {
  model: SimulatorModel
  dottedName: DottedName
  situation: Situation
  foldedSteps: DottedName[]
  draft?: Answer
  metric?: Metric
}

/** Everything the form reads about one rule, including staged edits and bounds checks. */
export function getRuleProjection<T extends PublicodesValue = PublicodesValue>({
  model,
  dottedName,
  situation,
  foldedSteps,
  draft,
  metric = CARBONE,
}: Props) {
  const evaluation = model.evaluate<T>(dottedName, metric)
  const rule = model.getRule(dottedName)
  const kind = getQuestionKind({ dottedName, rule, evaluation })
  const { activeNotifications } = getNotifications({
    dottedName,
    everyNotifications: model.everyNotifications,
    safeEvaluate: model.evaluate,
  })
  const parent = utils.ruleParent(dottedName) as DottedName
  const { category, suggestions, ...content } = getRuleContent({
    dottedName,
    rule,
  })
  const { mosaicChildren, noneOption } = getMosaicChildren({
    mosaicNode: rule?.rawNode.mosaique,
    everyMosaicChildrenWithParent: model.everyMosaicChildrenWithParent,
    dottedName,
  })
  const choices = getChoices({
    rule,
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
  const value = evaluation?.nodeValue as NodeValue
  const numericValue = toNumericValue(evaluation?.nodeValue)
  const displayValue = getDisplayValue({ value, kind })
  const answer =
    kind && kind !== 'notQuestion'
      ? (draft ??
        answerFromSituation(kind, situation, dottedName, mosaicChildren))
      : undefined
  const outOfBoundsQuestions = getOutOfBoundsQuestions({
    model,
    dottedName,
    answer,
    mosaicChildren,
  })

  return {
    ...content,
    /** The rule's category; for `ui . organisations`, the segment after it. */
    category,
    /** `'notQuestion'` when the rule is not a question. */
    kind,
    activeNotifications,
    suggestions,
    choices,
    mosaicChildren,
    /** The mosaic's none option label kind; undefined for a non-mosaic. */
    noneOption,
    parent,
    value,
    displayValue,
    numericValue,
    isMissing: missing,
    /** True when in `foldedSteps`, answered or not. */
    isFolded,
    /** Staged draft if present, otherwise committed answer. */
    answer,
    /** This question (or mosaic children) whose current numeric value is outside bounds. */
    outOfBoundsQuestions,
  }
}

export type RuleProjection = ReturnType<typeof getRuleProjection>
