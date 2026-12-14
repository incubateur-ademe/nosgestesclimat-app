import type {
  DottedName,
  NGCRuleNode,
  NodeValue,
  Suggestions,
} from '@incubateur-ademe/nosgestesclimat'
import type { SimulatorModel } from '../../model/createModel.ts'
import { toNumericValue } from '../../model/safeEvaluate.ts'
import { CARBONE, type Situation } from '../../types.ts'
import { answerFromSituation } from '../answers/answer.ts'
import { getOutOfBoundsQuestions, getRuleBounds } from './bounds.ts'
import { getChoices } from './getChoices.ts'
import { getDisplayValue } from './getDisplayValue.ts'
import { getMosaicChildren } from './getMosaicChildren.ts'
import { getNotifications } from './getNotifications.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import { isMissing } from './isMissing.ts'

export function getRawSuggestions(
  rule: NGCRuleNode | undefined
): Suggestions | undefined {
  return (rule?.rawNode.mosaique?.suggestions ?? rule?.rawNode.suggestions) as
    Suggestions | undefined
}

export interface Suggestion {
  label: string
  value: Suggestions[string]
}

interface Props {
  model: SimulatorModel
  dottedName: DottedName
  situation: Situation
  foldedSteps: DottedName[]
}

/** Committed question state and form metadata for one rule. */
export function getQuestionProjection({
  model,
  dottedName,
  situation,
  foldedSteps,
}: Props) {
  const evaluation = model.evaluate(dottedName, CARBONE)
  const rule = model.getRuleNode(dottedName)
  const ruleMetadata = model.getRule(dottedName)
  const value = evaluation?.nodeValue as NodeValue
  const numericValue = toNumericValue(evaluation?.nodeValue)
  const kind = getQuestionKind({ dottedName, rule, evaluation })
  const { activeNotifications } = getNotifications({
    dottedName,
    everyNotifications: model.everyNotifications,
    safeEvaluate: model.evaluate,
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
  const { floor, ceiling } = getRuleBounds(rule)
  const rawSuggestions = getRawSuggestions(rule)
  const suggestions: Suggestion[] = rawSuggestions
    ? Object.keys(rawSuggestions).map((key) => ({
        label: key,
        value: rawSuggestions[key],
      }))
    : []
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
    getBounds: (name) => getRuleBounds(model.getRuleNode(name)),
    dottedName,
    answer,
    mosaicChildren,
  })

  return {
    ...ruleMetadata,
    value,
    numericValue,
    /** `rawNode.question`: the question wording. */
    label: rule?.rawNode.question as string | undefined,
    /** `'notQuestion'` when the rule is not a question. */
    kind,
    activeNotifications,
    suggestions,
    choices,
    mosaicChildren,
    /** The mosaic's none option label kind; undefined for a non-mosaic. */
    noneOption,
    /** Minimum value (`rawNode.plancher`, default 0). */
    floor,
    /** Maximum value (`rawNode.plafond`, default 1e6). */
    ceiling,
    /** `rawNode.avertissement`: shown when the value is out of bounds. */
    warning: rule?.rawNode.avertissement as string | undefined,
    displayValue,
    isMissing: missing,
    /** True when in `foldedSteps`, answered or not. */
    isFolded,
    /** Committed answer for this question. */
    answer,
    /** This question (or mosaic children) whose current numeric value is outside bounds. */
    outOfBoundsQuestions,
  }
}

export type QuestionProjection = ReturnType<typeof getQuestionProjection>
