import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import { getChoices } from './getChoices.ts'
import { getDisplayValue } from './getDisplayValue.ts'
import { getIsMissing } from './getIsMissing.ts'
import { getNotifications } from './getNotifications.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import { getQuestionsOfMosaic } from './getQuestionsOfMosaic.ts'
import { getRuleContent } from './getRuleContent.ts'
import {
  CARBONE,
  type Metric,
  type Model,
  type PublicodesValue,
  type Situation,
} from './types.ts'

interface Props {
  model: Model
  dottedName: DottedName
  situation: Situation
  foldedSteps: DottedName[]
  metric?: Metric
}

/** Everything the form reads about one rule, as the model gives it. */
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
  const { questionsOfMosaicFromParent, aucunOption } = getQuestionsOfMosaic({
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
  const isMissing = getIsMissing({
    dottedName,
    situation,
    questionsOfMosaicFromParent,
  })
  const isFolded = foldedSteps.includes(dottedName)
  const value = model.evaluate(dottedName)?.nodeValue as NodeValue
  const numeric = model.evaluate(dottedName, metric)?.nodeValue
  const numericValue = Number(numeric) === numeric ? (numeric as number) : 0
  const displayValue = getDisplayValue({ value, kind })
  const situationValue =
    situation[dottedName] !== undefined
      ? model.evaluate<T>(situation[dottedName])?.nodeValue
      : undefined

  return {
    ...content,
    /** The rule's category; for `ui . organisations`, the segment after it. */
    category,
    /** `'notQuestion'` when the rule is not a question. */
    kind,
    activeNotifications,
    /** The model's suggestions, applied by name via commitSuggestion. */
    suggestions,
    /** Possible values, as partial dottedNames. */
    choices,
    /** The mosaic's child questions; empty for a non-mosaic. */
    questionsOfMosaicFromParent,
    /** The mosaic's « aucun » option; undefined for a non-mosaic. */
    aucunOption,
    parent,
    /** The rule's evaluated `nodeValue`. */
    value,
    /** Value as a display string (`true` → oui), without unit. */
    displayValue,
    /** Value as a number; 0 when not numeric. */
    numericValue,
    /** The answer as written, before plafond/arrondi mechanisms. */
    situationValue,
    /** True when the question has no answer. */
    isMissing,
    /** True when in `foldedSteps`, answered or not. */
    isFolded,
  }
}
