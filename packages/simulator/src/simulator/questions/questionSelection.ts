import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export type QuestionSelection =
  | readonly DottedName[]
  | {
      namespaces: readonly DottedName[]
      /** Exact question names excluded from this selection (not prefix-matched). */
      exclude?: readonly DottedName[]
    }

/** Rank of the most specific included namespace matching the question, or -1 when excluded or unmatched. */
export function getQuestionNamespaceRank(
  question: DottedName,
  selection: QuestionSelection
): number {
  const namespaces =
    'namespaces' in selection ? selection.namespaces : selection
  const exclude = 'namespaces' in selection ? selection.exclude : undefined

  if (exclude?.includes(question)) {
    return -1
  }

  let bestRank = -1
  let bestLength = -1
  for (let index = 0; index < namespaces.length; index++) {
    const namespace = namespaces[index]
    if (
      (question === namespace || question.startsWith(`${namespace} . `)) &&
      namespace.length > bestLength
    ) {
      bestRank = index
      bestLength = namespace.length
    }
  }
  return bestRank
}

/** Whether the question matches an included namespace and is not excluded. */
export function isSelectedQuestion(
  question: DottedName,
  selection: QuestionSelection
): boolean {
  return getQuestionNamespaceRank(question, selection) !== -1
}
