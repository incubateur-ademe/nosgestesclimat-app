import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { AnswerKind } from '@nosgestesclimat/simulator'
import type { Situation } from '../types'
import type { Draft } from './store'

const ouiNonToBoolean = (value: unknown): unknown =>
  value === 'oui' ? true : value === 'non' ? false : value

/** The committed answer, read back as a draft: the base the next edit builds on. */
export function draftFromSituation(
  kind: AnswerKind,
  situation: Situation,
  question: DottedName,
  children: DottedName[]
): Draft {
  const value = situation[question]
  switch (kind) {
    case 'boolean': {
      const bool = ouiNonToBoolean(value)
      return typeof bool === 'boolean' ? { kind, value: bool } : 'clear'
    }
    case 'number':
      return typeof value === 'number' ? { kind, value } : 'clear'
    case 'choices':
      return typeof value === 'string' ? { kind, value } : 'clear'
    case 'selectMosaic':
    case 'numberMosaic': {
      const parts = Object.fromEntries(
        children.map((child) => [
          child,
          situation[child] === null
            ? undefined
            : ouiNonToBoolean(situation[child]),
        ])
      )
      const none = children.every((child) => {
        const part = ouiNonToBoolean(situation[child])
        return part === false || part === 0
      })
      return { kind, none, parts }
    }
  }
}
