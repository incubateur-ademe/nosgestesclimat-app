import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode } from 'publicodes'
import type { Rule } from '../../model/getRule.ts'

interface Props {
  dottedName: DottedName
  rule: Rule | undefined
  evaluation: EvaluatedNode | null
}

export type QuestionKind =
  | 'notQuestion'
  | 'numberMosaic'
  | 'selectMosaic'
  | 'choices'
  | 'boolean'
  | 'number'

const booleanSecureTypes = ['présent', 'propriétaire']

export function getQuestionKind({
  dottedName,
  rule,
  evaluation,
}: Props): QuestionKind | undefined {
  if (!rule || !evaluation) return undefined

  if (!rule.label) {
    return 'notQuestion'
  }

  if (rule.mosaic?.type === 'selection') {
    return 'selectMosaic'
  }

  if (rule.mosaic?.type === 'nombre') {
    return 'numberMosaic'
  }

  if (
    (rule.unit === undefined && typeof evaluation.nodeValue !== 'number') ||
    booleanSecureTypes.some((key) => dottedName.includes(key))
  ) {
    return rule.hasChoices ? 'choices' : 'boolean'
  }

  return 'number'
}
