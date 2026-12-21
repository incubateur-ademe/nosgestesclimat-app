import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export type QuestionSelection =
  | readonly DottedName[]
  | {
      namespaces: readonly DottedName[]
      exclude?: readonly DottedName[]
    }

function matchesNamespace(
  question: DottedName,
  namespace: DottedName
): boolean {
  return question === namespace || question.startsWith(`${namespace} . `)
}

/** Rank of the most specific included namespace matching the question, or -1 when excluded or unmatched. */
export function getQuestionNamespaceRank(
  question: DottedName,
  selection: QuestionSelection
): number {
  const namespaces =
    'namespaces' in selection ? selection.namespaces : selection
  const exclude = 'namespaces' in selection ? selection.exclude : undefined

  if (exclude?.some((namespace) => matchesNamespace(question, namespace))) {
    return -1
  }

  let bestRank = -1
  let bestLength = -1
  for (let index = 0; index < namespaces.length; index++) {
    const namespace = namespaces[index]
    if (
      matchesNamespace(question, namespace) &&
      namespace.length > bestLength
    ) {
      bestRank = index
      bestLength = namespace.length
    }
  }
  return bestRank
}

/** Whether the question matches an included namespace and none of the excluded ones. */
export function isSelectedQuestion(
  question: DottedName,
  selection: QuestionSelection
): boolean {
  return getQuestionNamespaceRank(question, selection) !== -1
}
