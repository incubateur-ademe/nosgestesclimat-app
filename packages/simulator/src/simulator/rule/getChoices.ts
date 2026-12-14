import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Engine, SafeEvaluate } from '../../types.ts'
import type { QuestionKind } from './getQuestionKind.ts'

interface Props {
  dottedName: DottedName
  kind: QuestionKind | undefined
  engine: Engine | undefined
  safeEvaluate: SafeEvaluate
}

export function getChoices({
  dottedName,
  kind,
  engine,
  safeEvaluate,
}: Props): string[] | null {
  if (kind === 'choices' && engine) {
    const possibilities = engine
      .getPossibilitiesFor(dottedName)
      ?.filter(({ dottedName: possibilityDottedName }) => {
        // This removes all the possibilities that evaluate to `non applicable`
        // We can't use the native publicodes option `filterNotApplicable` from `getPossibilitiesFor` here because we can't enable filterNotApplicablePossibilities engine flag as it raises a "Maximum call stack size exceeded" error difficult to investigate. So we filter manually here.
        return (
          safeEvaluate({
            'est applicable': possibilityDottedName,
          })?.nodeValue === true
        )
      })
      .map(({ nodeValue }) => nodeValue)
      .filter((value): value is string => typeof value === 'string')

    return possibilities ?? []
  }
  return null
}
