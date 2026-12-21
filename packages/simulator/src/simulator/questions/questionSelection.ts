import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export type QuestionSelection = readonly DottedName[]

/** Rank of the most specific namespace matching the question, or -1 when none does. */
export function getQuestionNamespaceRank(
  question: DottedName,
  selection: QuestionSelection
): number {
  let bestRank = -1
  let bestLength = -1
  for (let index = 0; index < selection.length; index++) {
    const namespace = selection[index]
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

/** Whether the question equals a namespace in the selection or starts with `namespace . `. */
export function isSelectedQuestion(
  question: DottedName,
  selection: QuestionSelection
): boolean {
  return getQuestionNamespaceRank(question, selection) !== -1
}
