'use client'

import { carboneMetric } from '@/constants/model/metric'
import { useEngine } from '@/publicodes-state'
import type {
  DottedName,
  NGCRuleNode,
  NodeValue,
} from '@incubateur-ademe/nosgestesclimat'
import getQuestionKind from '@nosgestesclimat/simulator/getQuestionKind'
import getQuestionsOfMosaic from '@nosgestesclimat/simulator/getQuestionsOfMosaic'
import { utils } from 'publicodes'
import { useMemo } from 'react'
import type { Metric, PublicodesValue } from '../../types'
import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useOptionalSimulation,
} from '../useCurrentSimulation/useCurrentSimulation'
import useUser from '../useUser/useUser'
import useChoices from './hooks/useChoices'
import useContent from './hooks/useContent'
import useDisplayValue from './hooks/useDisplayValue'
import useMissing from './hooks/useMissing'
import useNotifications from './hooks/useNotifications'
import useSetValue from './hooks/useSetValue'

/**
 * A hook to get and set every information about a specific rule
 *
 * It should ALWAYS be used to access a rule (unless we need to compare mutliples rules with useEngine)
 */
export default function useRule<T extends PublicodesValue = PublicodesValue>(
  dottedName: DottedName,
  metric: Metric = carboneMetric
) {
  const {
    engine,
    safeGetRule,
    safeEvaluate,
    getValue,
    getNumericValue,
    parsedRules,
    everyNotifications,
    everyMosaicChildrenWithParent,
    addToEngineSituation,
    rawMissingVariables,
  } = useEngine()

  const simulation = useOptionalSimulation()
  const situation = simulation?.situation ?? EMPTY_SITUATION
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS
  const { updateCurrentSimulation } = useUser()

  const evaluation = useMemo(
    () => safeEvaluate<T>(dottedName, metric),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dottedName, engine, situation, metric]
  )

  const rule = useMemo<NGCRuleNode | undefined>(
    () => safeGetRule(dottedName),
    [dottedName, safeGetRule]
  )

  const kind = useMemo(
    () => getQuestionKind({ dottedName, rule, evaluation }),
    [dottedName, rule, evaluation]
  )

  const { activeNotifications } = useNotifications({
    dottedName,
    everyNotifications,
    safeEvaluate,
    situation,
  })

  const parent = useMemo(
    () => utils.ruleParent(dottedName),
    [dottedName]
  ) as DottedName

  const {
    category,
    title,
    abbreviatedTitle,
    label,
    description,
    icons,
    unit,
    plancher,
    plafond,
    warning,
    isInactive,
    suggestions,
  } = useContent({
    dottedName,
    rule,
  })

  const { questionsOfMosaicFromParent, aucunOption } = getQuestionsOfMosaic({
    mosaicNode: rule?.rawNode.mosaique,
    everyMosaicChildrenWithParent,
    dottedName,
  })

  const choices = useChoices({ rule, kind })

  const { isMissing, isFolded } = useMissing({
    dottedName,
    questionsOfMosaicFromParent,
    situation,
    foldedSteps,
  })

  const value = useMemo<NodeValue>(
    () => getValue(dottedName),
    // evaliuation must be in the dependency array
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dottedName, getValue, evaluation]
  )

  const numericValue = useMemo<number>(() => {
    return getNumericValue(dottedName, metric)
    // evaliuation must be in the dependency array
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getNumericValue, dottedName, metric, evaluation])

  const displayValue = useDisplayValue({
    value,
    kind,
  })

  const { setValue } = useSetValue({
    dottedName,
    parsedRules,
    safeGetRule,
    safeEvaluate,
    evaluation,
    kind,
    updateCurrentSimulation,
    addToEngineSituation,
    rawMissingVariables,
  })

  const situationValue =
    situation[dottedName] !== undefined
      ? safeEvaluate<T>(situation[dottedName])?.nodeValue
      : undefined
  return {
    /**
     * The kind of question ("notQuestion" if the rule is not a question)
     */
    kind,
    /**
     * The parent category of the rule
     */
    category,
    /**
     * The title of the rule ("title" in Publicodes)
     */
    title,
    /**
     * The abbreviated title of the rule ("rawNode.abréviation" in Publicodes)
     */
    abbreviatedTitle,
    /**
     * The label of the rule ("rawNode.question" in Publicodes)
     */
    label,
    /**
     * The description of the rule ("rawNode.description" in Publicodes)
     */
    description,
    /**
     * The icons of the rule ("rawNode.icônes" in Publicodes)
     */
    icons,
    /**
     * The unit of the rule ("rawNode.unité" in Publicodes)
     */
    unit,
    /**
     * The minimum value
     */
    plancher,
    /**
     * The maximum value
     */
    plafond,
    /**
     * A specific message to display if the value is under plancher or over plafond
     */
    warning,
    /**
     * True if the rule is not yet active ("rawNode.inactif" in Publicodes)
     */
    isInactive,
    /**
     * A list of suggestions to display as {label: value}
     */
    suggestions,
    /**
     * A list of choices to display as partial dottedNames
     */
    choices,
    /**
     * A list of active (that should be displayed) notifications associated with the rule
     */
    activeNotifications,
    /**
     * A list of questions to display inside the mosaic (if the rule is a mosaic parent)
     */
    questionsOfMosaicFromParent,
    /**
     * The "aucun" option of the mosaic (if the rule is a mosaic). Undefined otherwise
     */
    aucunOption,
    /**
     * The direct parent of the rule
     */
    parent,
    /**
     * The value of the rule ("nodeValue" in Publicodes)
     */
    value,
    /**
     * The value formated as string (true => oui) or number,  without the unit
     */
    displayValue,
    /**
     * The value as a number (0 if the value is not a number)
     */
    numericValue,
    /**
     * The value of the rule, before publicodes mechanisms (plafond, arrondi, etc) where applied
     */
    situationValue,
    /**
     * True if the question is not answered
     */
    isMissing,
    /**
     * True if the question is in the folded steps (answered or not)
     */
    isFolded,
    /**
     * Setter for the value of the rule, with the possibility to add a dottedName in the foldedSteps
     */
    setValue,
  }
}
