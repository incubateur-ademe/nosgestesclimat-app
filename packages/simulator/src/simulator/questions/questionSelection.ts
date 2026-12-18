import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export type QuestionSelection = readonly DottedName[]

/** Rank of the most specific root matching the question, or -1 when none does. */
export function getQuestionRootRank(
  question: DottedName,
  selection: QuestionSelection
): number {
  let bestRank = -1
  let bestLength = -1
  for (let index = 0; index < selection.length; index++) {
    const root = selection[index]
    if (
      (question === root || question.startsWith(`${root} . `)) &&
      root.length > bestLength
    ) {
      bestRank = index
      bestLength = root.length
    }
  }
  return bestRank
}

/** Whether the question equals a root of the selection or starts with `root . `. */
export function isSelectedQuestion(
  question: DottedName,
  selection: QuestionSelection
): boolean {
  return getQuestionRootRank(question, selection) !== -1
}
