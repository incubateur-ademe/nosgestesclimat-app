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
  const content = getRuleContent({ dottedName, rule })
  const suggestions = content.suggestions.map((suggestion) => ({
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
    kind,
    activeNotifications,
    suggestions,
    choices,
    questionsOfMosaicFromParent,
    aucunOption,
    parent,
    value,
    displayValue,
    numericValue,
    situationValue,
    isMissing,
    isFolded,
  }
}
