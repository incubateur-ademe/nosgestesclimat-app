import personas from '@incubateur-ademe/nosgestesclimat/public/personas-fr.json' with { type: 'json' }
import { prisma } from '@nosgestesclimat/core/prisma/client'
import type { Locator, Page } from '@playwright/test'
import { DEFAULT_FLAGS } from '../fixtures'
import { getCarbonFootprintElem } from '../helpers/carbon-footprint'
import { expect, test } from '../local/fixtures'
import { NGCTest } from '../page-objects/ngc-test'

test.setTimeout(250_000)
for (const [dottedName, persona] of Object.entries(personas)) {
  test(`It should work for persona « ${persona.nom} »`, async ({ page }) => {
    const ngcTest = new NGCTest(page)

    await ngcTest.start()
    await ngcTest.answerTest(persona.situation)
    await expect(page).toHaveURL(/\/fin/)

    // A change in how the test writes the answers shows up as a snapshot diff:
    // `--update-snapshots` records it when it is intended.
    expect(await getSavedAnswers()).toMatchSnapshot(
      `${dottedName.replace('personas . ', '').replaceAll(' ', '-')}.json`
    )
  })
}

test.describe('With the housing surface slider variant', () => {
  test(`It should let the user enter the surface with the slider's editable value`, async ({
    page,
    featureFlags,
  }) => {
    await featureFlags.set({
      ...DEFAULT_FLAGS,
      'ab-test-slider-housing-surface': 'slider',
    })

    const persona = personas['personas . yoram']
    const surface = persona.situation['logement . surface']
    const ngcTest = new NGCTest(page, { sliderQuestions: true })
    let surfaceAnsweredWithInput = false

    await ngcTest.start()
    await ngcTest.answerTest(persona.situation, {
      onAnswer: async (answer) => {
        if (answer.question !== 'logement . surface') return

        expect(answer.via).toBe('input')
        expect(answer.value).toBe(surface)
        surfaceAnsweredWithInput = true

        const slider = page.getByTestId('housing-surface-slider')
        await expect(slider).toBeVisible()
        await expect(slider).toHaveAttribute(
          'aria-valuetext',
          `${surface} m², environ un 3 pièces (2 chambres)`
        )
        const input = page.getByTestId('logement . surface')
        await expect(input).toBeVisible()
        await expect(input).toHaveValue(String(surface))
        await expect.poll(() => ngcTest.isNextButtonEnabled()).toBe(true)
      },
    })

    await expect(page).toHaveURL(/\/fin/)
    expect(surfaceAnsweredWithInput).toBe(true)
  })
})

/** The answers of the latest simulation, as saved. */
async function getSavedAnswers() {
  const { situation, foldedSteps } = await prisma.simulation.findFirstOrThrow({
    select: { situation: true, foldedSteps: true },
    orderBy: { createdAt: 'desc' },
  })
  const sortedSituation = Object.fromEntries(
    Object.entries(situation as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b)
    )
  )
  return JSON.stringify({ situation: sortedSituation, foldedSteps }, null, 2)
}

test.describe('It should be possible to deselect an answer', () => {
  test(`for boolean`, async ({ page }) => {
    const ngcTest = new NGCTest(page)

    await testDeselectAnswer(
      ngcTest,
      page,
      () => ngcTest.isBooleanQuestion(),
      () => ngcTest.page.getByTestId(/oui-label/)
    )
  })

  test(`for multiple answer`, async ({ page }) => {
    const ngcTest = new NGCTest(page)

    await testDeselectAnswer(
      ngcTest,
      page,
      () => ngcTest.isChoicesQuestion(),
      () => ngcTest.page.getByTestId(/-label/).last()
    )
  })

  test(`for mosaic`, async ({ page }) => {
    const ngcTest = new NGCTest(page)

    await testDeselectAnswer(
      ngcTest,
      page,
      () => ngcTest.isSelectionMosaic(),
      () => ngcTest.page.getByTestId(/oui-label/).first()
    )
  })
})

/**
 * Helper function to test deselection behavior for any question type
 */
async function testDeselectAnswer(
  ngcTest: NGCTest,
  page: Page,
  isQuestionType: () => Promise<boolean>,
  getAnswerInput: () => Locator
) {
  //  1. Trouver la question du type spécifique
  await ngcTest.start()
  while (!(await isQuestionType())) {
    await ngcTest.skipButton().click()
  }

  //  2. Récupérer la valeur du bilan
  await page.waitForTimeout(1000)
  const carbonFootprintValueBeforeChange =
    await getCarbonFootprintElem(page).innerText()

  //  3. Selectionner une réponse
  const answerInput = getAnswerInput()
  await answerInput.click()

  //  4. Vérifier que le bouton suivant est affiché
  await expect(ngcTest.page.getByTestId('next-question-button')).toBeVisible()
  //  5. Recliquer sur l'element (input) en question
  await answerInput.click()

  //  6. Vérifier que la valeur du bilan est identique au 2.
  await page.waitForTimeout(2000)
  const carbonFootprintValueAfterChange = getCarbonFootprintElem(page)

  await expect(carbonFootprintValueAfterChange).toHaveText(
    carbonFootprintValueBeforeChange
  )

  //  7. Vérifier que le bouton « je ne sais pas » est affiché
  await expect(ngcTest.page.getByTestId('skip-question-button')).toBeVisible()
}
