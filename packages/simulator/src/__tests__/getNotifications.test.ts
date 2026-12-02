import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { getNotifications } from '../getNotifications.ts'
import type { SafeEvaluate } from '../types.ts'

const everyNotifications = [
  'transport . notif générale',
  'transport . voiture . notif carburant',
  'logement . climatisation . notif fluides frigorigènes',
] as DottedName[]

const activeWhen = (active: string[]): SafeEvaluate =>
  ((notification: string) => ({
    nodeValue: active.includes(notification),
  })) as unknown as SafeEvaluate

const allActive = activeWhen(everyNotifications)

describe('getNotifications', () => {
  it('gives a rule the notifications of its category and of its subcategory', () => {
    expect(
      getNotifications({
        dottedName: 'transport . voiture . km' as DottedName,
        everyNotifications,
        safeEvaluate: allActive,
      }).activeNotifications
    ).toEqual([
      'transport . notif générale',
      'transport . voiture . notif carburant',
    ])
  })

  it('leaves out the notifications of another subcategory', () => {
    expect(
      getNotifications({
        dottedName: 'transport . avion . usager' as DottedName,
        everyNotifications,
        safeEvaluate: allActive,
      }).activeNotifications
    ).toEqual(['transport . notif générale'])
  })

  it('keeps only the notifications the situation makes active', () => {
    expect(
      getNotifications({
        dottedName: 'transport . voiture . km' as DottedName,
        everyNotifications,
        safeEvaluate: activeWhen(['transport . voiture . notif carburant']),
      }).activeNotifications
    ).toEqual(['transport . voiture . notif carburant'])
  })
})
