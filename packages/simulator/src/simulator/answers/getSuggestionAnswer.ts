import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { SimulatorModel } from '../../model/createModel.ts'
import { getQuestionKind } from '../questions/getQuestionKind.ts'
import type { Answer, AnswerKind } from './answer.ts'

const getAnswerKind = (
  model: SimulatorModel,
  question: DottedName
): AnswerKind | undefined => {
  const kind = getQuestionKind({
    dottedName: question,
    rule: model.hasRule(question) ? model.getRule(question) : undefined,
    evaluation: model.evaluate(question),
  })
  return kind && kind !== 'notQuestion' ? kind : undefined
}

/** Resolve a named suggestion into the answer it applies. Unknown names are a bug. */
export function getSuggestionAnswer(
  model: SimulatorModel,
  question: DottedName,
  label: string
): Answer {
  const suggestion = model
    .getRule(question)
    .suggestions.find((entry) => entry.label === label)
  if (suggestion === undefined) {
    throw new Error(`Unknown suggestion "${label}" for ${question}`)
  }
  const kind = getAnswerKind(model, question)
  if (!kind) {
    throw new Error(`${question} is not a question`)
  }

  if (kind === 'selectMosaic' || kind === 'numberMosaic') {
    const mosaicChildren = model.everyMosaicChildrenWithParent[question] ?? []
    // The model encodes a mosaic's "option aucun" suggestion as a bare string.
    if (suggestion.value === null || typeof suggestion.value !== 'object') {
      return { kind, none: true, children: {} }
    }
    const entries = Object.entries(
      suggestion.value as Record<string, unknown>
    ).map(
      ([child, childValue]) =>
        [
          utils.disambiguateReference(
            model.parsedRules ?? {},
            question,
            child
          ) as DottedName,
          childValue,
        ] as const
    )

    if (kind === 'selectMosaic') {
      const children: Partial<Record<DottedName, boolean>> = Object.fromEntries(
        entries.map(([child, childValue]) => [
          child,
          childValue === 'oui' || childValue === true,
        ])
      )
      return {
        kind,
        none: mosaicChildren.every((child) => children[child] !== true),
        children,
      }
    }
    const children: Partial<Record<DottedName, number>> = Object.fromEntries(
      entries.map(([child, childValue]) => [child, Number(childValue)])
    )
    return {
      kind,
      none: mosaicChildren.every((child) => (children[child] ?? 0) === 0),
      children,
    }
  }

  switch (kind) {
    case 'boolean':
      return {
        kind,
        value:
          suggestion.value === 'oui'
            ? true
            : suggestion.value === 'non'
              ? false
              : Boolean(suggestion.value),
      }
    case 'number':
      return { kind, value: Number(suggestion.value) }
    case 'choices':
      return { kind, value: String(suggestion.value) }
  }
}
