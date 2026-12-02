import type { NodeValue } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionKind } from './getQuestionKind.ts'

interface Props {
  value: NodeValue
  kind: QuestionKind | undefined
}

export default function getDisplayValue({ value, kind }: Props): string {
  if (kind === 'choices') {
    const stringValue = String(value)
    return stringValue.startsWith("'")
      ? stringValue.substring(1, stringValue.length - 1)
      : stringValue
  }
  if (kind === 'boolean') {
    return value === true
      ? 'oui'
      : value === false || value === null // `value` is null when `ruleDisabledByItsParent` knowing that the parent becomes `null` according to this value.
        ? 'non'
        : ''
  }
  if (kind === 'numberMosaic' || kind === 'selectMosaic') {
    return 'mosaic'
  }
  if (Number(value) === value) {
    return String(value)
  }
  return ''
}
