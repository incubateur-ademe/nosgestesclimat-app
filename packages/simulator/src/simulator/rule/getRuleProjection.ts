import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { SimulatorModel } from '../../model/createModel.ts'
import { toNumericValue } from '../../model/safeEvaluate.ts'
import {
  CARBONE,
  type Metric,
  type PublicodesValue,
  type Situation,
} from '../../types.ts'
import { answerFromSituation } from '../answers/answer.ts'
import { getOutOfBoundsQuestions, getRuleBounds } from './bounds.ts'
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
  metric?: Metric
}

/** Everything the form reads about one rule for the committed simulation state. */
export function getRuleProjection<T extends PublicodesValue = PublicodesValue>({
  model,
  dottedName,
  situation,
  foldedSteps,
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
      ? answerFromSituation(kind, situation, dottedName, mosaicChildren)
      : undefined
  const outOfBoundsQuestions = getOutOfBoundsQuestions({
    getBounds: (name) => getRuleBounds(model.getRule(name)),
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
    /** Committed answer for this question. */
    answer,
    /** This question (or mosaic children) whose current numeric value is outside bounds. */
    outOfBoundsQuestions,
  }
}

export type RuleProjection = ReturnType<typeof getRuleProjection>
