import type {
  DottedName,
  SuggestionValue,
} from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { Answer } from './answer.ts'
import type { QuestionKind } from './getQuestionKind.ts'
import type { ParsedRules } from './types.ts'

interface Props {
  question: DottedName
  kind: QuestionKind | undefined
  value: SuggestionValue | Record<string, SuggestionValue>
  parsedRules: ParsedRules | undefined
}

/**
 * The answer a suggestion gives. A mosaic's suggestion names its parts in
 * short: they are resolved from the question.
 */
export function suggestionAnswer({
  question,
  kind,
  value,
  parsedRules,
}: Props): Answer | undefined {
  const parts =
    typeof value === 'object'
      ? Object.entries(value).map(
          ([part, partValue]) =>
            [
              utils.disambiguateReference(
                parsedRules ?? {},
                question,
                part
              ) as DottedName,
              partValue,
            ] as const
        )
      : undefined

  switch (kind) {
    case 'boolean':
      return value === 'oui' || value === 'non'
        ? { kind, value: value === 'oui' }
        : undefined
    case 'number':
      return typeof value === 'number' ? { kind, value } : undefined
    case 'choices':
      return typeof value === 'string' ? { kind, value } : undefined
    case 'selectMosaic':
      return parts
        ? {
            kind,
            none: false,
            parts: Object.fromEntries(
              parts.map(([part, partValue]) => [part, partValue === 'oui'])
            ),
          }
        : undefined
    case 'numberMosaic':
      return parts
        ? {
            kind,
            none: false,
            parts: Object.fromEntries(
              parts.filter(
                (entry): entry is readonly [DottedName, number] =>
                  typeof entry[1] === 'number'
              )
            ),
          }
        : undefined
    default:
      return undefined
  }
}
