import type { Page } from '@playwright/test'
import { DEFAULT_FLAGS } from '../fixtures'
import { expect, test } from '../local/fixtures'
import { NGCTest } from '../page-objects/ngc-test'

test.setTimeout(250_000)

async function openHousingMembersQuestion(page: Page) {
  const ngcTest = new NGCTest(page)
  await ngcTest.start()
  const url = new URL(page.url())
  url.searchParams.set('question', 'logement.habitants')
  await page.goto(url.toString())
  await page
    .getByTestId('logement . habitants')
    .or(page.getByText('Vous êtes déjà compté'))
    .first()
    .waitFor()
  return ngcTest
}

test.describe('With the detailed housing members variant', () => {
  test('calculates part-time members, restores the breakdown, and manages focus', async ({
    page,
    featureFlags,
  }) => {
    await featureFlags.set({
      ...DEFAULT_FLAGS,
      'ab-test-housing-members': 'detailed',
    })
    const ngcTest = await openHousingMembersQuestion(page)

    await expect(page.getByText('Vous êtes déjà compté')).toBeVisible()
    await page
      .getByRole('button', {
        name: 'Ajouter des personnes qui ne sont pas là 100 % du temps',
      })
      .click()

    const addPerson = page.getByRole('button', {
      name: 'Ajouter une personne',
    })
    await addPerson.click()
    const radios = page.getByRole('radio')
    await expect(radios.first()).toBeFocused()
    await page.getByText('La moitié du temps garde alternée, ½').first().click()

    await addPerson.click()
    await page.getByText('La moitié du temps garde alternée, ½').last().click()

    const summary = page.getByTestId('housing-members-summary')
    await expect(summary).toContainText('2 personnes au total')
    await expect(summary).toContainText(
      'Votre part personnelle du logement : 50 %'
    )
    await expect.poll(() => ngcTest.isNextButtonEnabled()).toBe(true)

    await page.reload()
    await expect(page.getByTestId('housing-members-summary')).toContainText(
      '2 personnes au total'
    )
    await expect(page.getByRole('radio')).toHaveCount(8)

    await page.getByRole('button', { name: 'Retirer la personne 1' }).click()
    await expect(page.getByRole('radio').first()).toBeFocused()
    await expect(page.getByTestId('housing-members-summary')).toContainText(
      '1,5 personnes au total'
    )
  })

  test('blocks an incomplete row and clears local state when skipping', async ({
    page,
    featureFlags,
  }) => {
    await featureFlags.set({
      ...DEFAULT_FLAGS,
      'ab-test-housing-members': 'detailed',
    })
    const ngcTest = await openHousingMembersQuestion(page)

    await page
      .getByRole('button', {
        name: 'Ajouter des personnes qui ne sont pas là 100 % du temps',
      })
      .click()
    await page.getByRole('button', { name: 'Ajouter une personne' }).click()

    await expect(page.getByTestId('housing-members-summary')).toContainText(
      'Complétez la fréquence'
    )
    await expect.poll(() => ngcTest.isNextButtonEnabled()).toBe(false)

    await page.getByTestId('skip-question-button').click()
    await expect(page.getByText('Vous êtes déjà compté')).toBeHidden()

    const storedKeys = await page.evaluate(() =>
      Object.keys(localStorage).filter((key) =>
        key.endsWith('::logement . habitants')
      )
    )
    expect(storedKeys).toEqual([])
  })
})

test.describe('With the housing members control variant', () => {
  test('keeps the existing question input', async ({ page, featureFlags }) => {
    await featureFlags.set({
      ...DEFAULT_FLAGS,
      'ab-test-housing-members': 'control',
    })
    await openHousingMembersQuestion(page)

    await expect(page.getByTestId('logement . habitants')).toBeVisible()
    await expect(page.getByText('Vous êtes déjà compté')).toBeHidden()
  })
})
