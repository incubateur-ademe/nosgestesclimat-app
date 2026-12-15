import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import { memoize } from '../../memoize.ts'
import type { SimulatorModel } from '../../model/createModel.ts'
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

function projectQuestion({ model, dottedName, situation, foldedSteps }: Props) {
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
  const { activeNotifications } = getNotifications({
    dottedName,
    everyNotifications: model.everyNotifications,
    safeEvaluate: model.evaluate,
  })
  const mosaicChildren = rule.mosaic?.children ?? []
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
    getBounds: (name) => model.getRule(name),
    dottedName,
    answer,
    mosaicChildren,
  })

  return {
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
    isMissing: missing,
    /** True when in `foldedSteps`, answered or not. */
    isFolded,
    /** Committed answer for this question. */
    answer,
    /** This question (or mosaic children) whose current numeric value is outside bounds. */
    outOfBoundsQuestions,
  }
}

export type QuestionProjection = ReturnType<typeof projectQuestion>

const projectionsByState = memoize(
  (model: SimulatorModel, situation: Situation, foldedSteps: DottedName[]) => {
    const projections = new Map<DottedName, QuestionProjection>()
    return (dottedName: DottedName): QuestionProjection => {
      const cached = projections.get(dottedName)
      if (cached) return cached
      const projection = projectQuestion({
        model,
        dottedName,
        situation,
        foldedSteps,
      })
      projections.set(dottedName, projection)
      return projection
    }
  }
)

/** Committed question state and form metadata for one rule. */
export function getQuestionProjection(props: Props): QuestionProjection {
  return projectionsByState(
    props.model,
    props.situation,
    props.foldedSteps
  )(props.dottedName)
}
