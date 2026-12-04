import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import { getChoices } from './getChoices.ts'
import { getDisplayValue } from './getDisplayValue.ts'
import { getIsMissing } from './getIsMissing.ts'
import { getNotifications } from './getNotifications.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import { getQuestionsOfMosaic } from './getQuestionsOfMosaic.ts'
import { getRuleContent } from './getRuleContent.ts'
import type { Simulator } from './simulator.ts'
import { CARBONE } from './simulator.ts'
import { suggestionAnswer } from './suggestionAnswer.ts'
import type { Metric, PublicodesValue, Situation } from './types.ts'

interface Props {
  simulator: Simulator
  dottedName: DottedName
  situation: Situation
  foldedSteps: DottedName[]
  metric?: Metric
}

/** Everything the form reads about one rule, as the model gives it. */
export function getRuleProjection<T extends PublicodesValue = PublicodesValue>({
  simulator,
  dottedName,
  situation,
  foldedSteps,
  metric = CARBONE,
}: Props) {
  const evaluation = simulator.evaluate<T>(dottedName, metric)
  const rule = simulator.getRule(dottedName)
  const kind = getQuestionKind({ dottedName, rule, evaluation })
  const { activeNotifications } = getNotifications({
    dottedName,
    everyNotifications: simulator.everyNotifications,
    safeEvaluate: simulator.evaluate,
  })
  const parent = utils.ruleParent(dottedName) as DottedName
  const {
    category,
    suggestions: rawSuggestions,
    ...content
  } = getRuleContent({ dottedName, rule })
  const suggestions = rawSuggestions.map((suggestion) => ({
    ...suggestion,
    answer: suggestionAnswer({
      question: dottedName,
      kind,
      value: suggestion.value,
      parsedRules: simulator.parsedRules,
    }),
  }))
  const { questionsOfMosaicFromParent, aucunOption } = getQuestionsOfMosaic({
    mosaicNode: rule?.rawNode.mosaique,
    everyMosaicChildrenWithParent: simulator.everyMosaicChildrenWithParent,
    dottedName,
  })
  const choices = getChoices({
    rule,
    kind,
    engine: simulator.engine,
    safeEvaluate: simulator.evaluate,
  })
  const isMissing = getIsMissing({
    dottedName,
    situation,
    questionsOfMosaicFromParent,
  })
  const isFolded = foldedSteps.includes(dottedName)
  const value = simulator.getValue(dottedName) as NodeValue
  const numericValue = simulator.getNumericValue(dottedName, metric)
  const displayValue = getDisplayValue({ value, kind })
  const situationValue =
    situation[dottedName] !== undefined
      ? simulator.evaluate<T>(situation[dottedName])?.nodeValue
      : undefined

  return {
    ...content,
    /** The rule's category; for `ui . organisations`, the segment after it. */
    category,
    /** `'notQuestion'` when the rule is not a question. */
    kind,
    activeNotifications,
    /** Each suggestion with the answer it gives. */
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
