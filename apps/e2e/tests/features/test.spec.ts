import personas from '@incubateur-ademe/nosgestesclimat/public/personas-fr.json' with { type: 'json' }
import type { Locator, Page } from '@playwright/test'
import { getCarbonFootprintElem } from '../helpers/carbon-footprint'
import { expect, test } from '../local/fixtures'
import { NGCTest } from '../page-objects/ngc-test'

test.setTimeout(250_000)

test.describe('With the housing surface slider', () => {
  test(`It should let the user answer with the slider and hide the exact value field below 300 m²`, async ({
    page,
  }) => {
    const persona = personas['personas . yoram']
    const surface = persona.situation['logement . surface']
    const ngcTest = new NGCTest(page)
    let surfaceAnsweredWithSlider = false

    await ngcTest.start()
    await ngcTest.answerTest(persona.situation, {
      onAnswer: async (answer) => {
        if (answer.question !== 'logement . surface') return

        expect(answer.value).toBe(surface)
        surfaceAnsweredWithSlider = true

        const slider = page.getByTestId('housing-surface-slider')
        await expect(slider).toBeVisible()
        await expect(slider).toHaveAttribute(
          'aria-valuetext',
          `${surface} m², environ un 3 pièces (2 chambres)`
        )
        await expect(page.getByTestId('logement . surface')).toHaveCount(0)
        await expect(
          page.getByTestId('housing-surface-slider-exact-value')
        ).toHaveCount(0)
        await expect.poll(() => ngcTest.isNextButtonEnabled()).toBe(true)
      },
    })

    await expect(page).toHaveURL(/\/fin/)
    expect(surfaceAnsweredWithSlider).toBe(true)
  })

  test(`It should show the exact value field at 300 m² and let the user enter a value above 300 m²`, async ({
    page,
  }) => {
    const persona = personas['personas . yoram']
    const situation = {
      ...persona.situation,
      'logement . surface': 350,
    }
    const ngcTest = new NGCTest(page)
    let surfaceAnsweredWithExactValue = false

    await ngcTest.start()
    await ngcTest.answerTest(situation, {
      onAnswer: async (answer) => {
        if (answer.question !== 'logement . surface') return

        expect(answer.value).toBe(350)
        surfaceAnsweredWithExactValue = true

        const slider = page.getByTestId('housing-surface-slider')
        await expect(slider).toBeVisible()
        await expect(slider).toHaveAttribute(
          'aria-valuetext',
          '350 m², Plus de 5 pièces (4 chambres)'
        )
        await expect(
          page.getByTestId('housing-surface-slider-exact-value')
        ).toBeVisible()
        const input = page.getByTestId('logement . surface')
        await expect(input).toBeVisible()
        await expect(input).toHaveValue('350')
        await expect.poll(() => ngcTest.isNextButtonEnabled()).toBe(true)
      },
    })

    await expect(page).toHaveURL(/\/fin/)
    expect(surfaceAnsweredWithExactValue).toBe(true)
  })
})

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
