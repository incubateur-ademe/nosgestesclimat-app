import { faker } from '@faker-js/faker'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import type { Simulation } from '@nosgestesclimat/core/features/simulations/types/simulation'
import { userFactory } from '@nosgestesclimat/core/features/users/factories/user.factory'
import type { VerifiedUser } from '@nosgestesclimat/core/features/users/types/user'
import { START_SIMULATION_PATH, TEST_EMAIL_DOMAIN } from '../constants'
import {
  SEEDED_FOOTPRINT_SOURCES,
  seedEvaluatedSimulation,
} from '../helpers/footprint-sources'
import { signIn } from '../helpers/session'
import { UserMailbox } from '../helpers/user-mailbox'
import { type Page, test as base, expect } from '../local/fixtures'
import { NGCTest } from '../page-objects/ngc-test'

/**
 * The users are seeded in the e2e database with the core factories and signed
 * in through helpers/session; the default context stays a fresh new visitor
 * (localVisitorState), so the login flow runs unauthenticated.
 *
 * Each signed-in describe aliases its extended test type (whose sign-in fixture
 * is automatic) to `test`, so the tests are declared the usual way.
 */
const test = base.extend<{
  /** A verified user seeded in the e2e database, not signed in. */
  user: VerifiedUser
}>({
  user: async ({}, use) => {
    await use(await userFactory.verified().create())
  },
})

/** Test type whose context is signed in as a freshly seeded verified user. */
const signedInTest = test.extend<{ signedInUser: VerifiedUser }>({
  signedInUser: [
    async ({ context }, use) => {
      const user = await userFactory.verified().create()
      await signIn(context, user)
      await use(user)
    },
    { auto: true },
  ],
})

interface SignedInUserWithSimulation {
  user: VerifiedUser
  simulation: Simulation
}

/** Test type signed in as a verified user owning one completed simulation. */
const simulationDeletionTest = signedInTest.extend<{
  signedInUserWithSimulation: SignedInUserWithSimulation
}>({
  signedInUserWithSimulation: [
    async ({ signedInUser }, use) => {
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: signedInUser.id })
        .withValidComputedResults()
        .create()
      await use({ user: signedInUser, simulation })
    },
    { auto: true },
  ],
})

/**
 * Test type signed in as a verified user owning one completed simulation
 * whose rule evaluations are stored (helpers/footprint-sources).
 */
const evaluatedSimulationTest = signedInTest.extend<{
  signedInUserWithEvaluatedSimulation: SignedInUserWithSimulation
}>({
  signedInUserWithEvaluatedSimulation: [
    async ({ signedInUser }, use) => {
      const simulation = await seedEvaluatedSimulation(signedInUser.id)
      await use({ user: signedInUser, simulation })
    },
    { auto: true },
  ],
})

test.describe('Login - invalid verification code', () => {
  test('should display error when entering a wrong code', async ({
    page,
    user,
  }) => {
    await page.goto('/connexion')

    const emailInput = page.getByTestId('verification-code-email-input')
    await expect(emailInput).toBeVisible()
    await emailInput.scrollIntoViewIfNeeded()
    await emailInput.fill(user.email)
    await page.waitForTimeout(500)
    await emailInput.press('Enter')

    const codeInput = page.getByTestId('verification-code-input')
    await expect(codeInput).toBeInViewport()

    await codeInput.fill('000000')
    await page.getByTestId('verification-code-submit-button').click()

    await expect(page.getByText('Le code est invalide')).toBeVisible()
  })
})

test.describe('Logout', () => {
  // The tests below run signed in: alias the extended test type to keep the
  // usual `test(...)` declaration shape.
  const test = signedInTest

  test('should log out and redirect to homepage', async ({ page }) => {
    await page.goto('/mon-espace')
    await expect(page.getByTestId('my-results-tab')).toBeVisible()

    await page.getByTestId('my-space-button').click()

    await page.getByTestId('my-space-logout-button').click()

    await expect(page).toHaveURL('/')

    // The header belongs to the App Shell, rendered from the session: a soft
    // navigation replaying a cached shell would still show the logged-in menu.
    await expect(page.getByTestId('my-space-connexion-link')).toBeVisible()

    // After logout, the personal space must redirect to the login page. This
    // redirect is served through the PPR/RSC stream (the unauthorized
    // boundary calls `redirect('/connexion')`), which can abort the document
    // load in Chromium (net::ERR_ABORTED). Commit to the navigation first,
    // then assert where the app actually lands.
    await page
      .goto('/mon-espace', { waitUntil: 'commit' })
      .catch(() => undefined)
    await expect(page).toHaveURL(/\/connexion/)
  })
})

test.describe('Email change', () => {
  // Same alias as above: the test runs signed in as a seeded verified user.
  const test = signedInTest

  // @TODO: re-enable once a reload renders the stored address: the page can
  // still show the previous one after the change.
  // https://github.com/incubateur-ademe/nosgestesclimat-app/pull/2200#discussion_r4695788511
  test.fixme('can change email from personal space', async ({ page }) => {
    const newEmail = faker.internet.email({
      provider: TEST_EMAIL_DOMAIN,
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
    })

    await page.goto('/mon-espace/parametres')
    await expect(page.getByTestId('user-email-display')).toBeVisible()

    await page.getByTestId('edit-email-button').click()

    await page.locator('input[name="email"]').first().fill(newEmail)
    await page.getByTestId('submit-button').click()

    const codeInput = page.getByTestId('verification-code-input')
    await expect(codeInput).toBeInViewport()

    const code = await new UserMailbox(newEmail).getVerificationCode()
    await codeInput.fill(code)

    await page.getByTestId('verification-code-submit-button').click()

    await expect(page.getByTestId('success-message')).toBeVisible()
    await expect(page.getByTestId('user-email-display')).toHaveText(
      newEmail.toLowerCase()
    )

    // The page could hold the address the update returned: reload to read the
    // one the server stored.
    await page.reload()
    await expect(page.getByTestId('user-email-display')).toHaveText(
      newEmail.toLowerCase()
    )
  })
})

test.describe('Simulation deletion', () => {
  // The test runs signed in as a verified user owning one completed
  // simulation (seeded below through the auto fixture).
  const test = simulationDeletionTest

  test.setTimeout(120_000)

  test('can delete a simulation from personal space', async ({ page }) => {
    const ngcTest = new NGCTest(page)

    await page.goto(START_SIMULATION_PATH)
    await ngcTest.skipAllQuestions()

    await page.goto('/mon-espace')
    await expect(page.getByTestId('results-list-title')).toBeVisible()

    const deleteButtons = page.getByTestId('delete-simulation-button')
    const initialCount = await deleteButtons.count()
    expect(initialCount).toBeGreaterThan(0)

    await deleteButtons.first().click()
    await page.getByTestId('confirm-delete-simulation-button').click()

    // The deletion goes through a server action (fetch + revalidatePath); on a
    await expect(deleteButtons).toHaveCount(initialCount - 1)
  })
})

test.describe('Simulation result detail', () => {
  // The test runs signed in as a verified user owning one completed
  // simulation evaluated by the server (seeded through the auto fixture).
  const test = evaluatedSimulationTest

  test('displays the footprint sources of the simulation', async ({
    page,
    signedInUserWithEvaluatedSimulation: { simulation },
  }) => {
    await page.goto(`/mon-espace/resultats/${simulation.id}`)

    const section = page.getByRole('region', {
      name: /D.où vient votre empreinte/,
    })
    await expect(section).toBeVisible()

    const row = (rank: number) =>
      section.getByTestId(`footprint-source-row-${rank}`)
    await expect(row(1)).toContainText('1er poste')
    await expect(row(1)).toContainText(SEEDED_FOOTPRINT_SOURCES[0])
    await expect(row(3)).toBeVisible()
    await expect(row(4)).toBeHidden()
    await expect(
      section.getByRole('button', {
        name: new RegExp(
          `Voir plus de postes.*\\(3/${SEEDED_FOOTPRINT_SOURCES.length}\\)`
        ),
      })
    ).toBeVisible()
  })
})

test.describe('Account deletion', () => {
  // Same alias as above: the test runs signed in as a seeded verified user.
  const test = signedInTest

  /** Opens the settings page, then the deletion dialog it holds. */
  const openDeletionDialog = async (page: Page) => {
    await page.goto('/mon-espace/parametres')
    await page.getByRole('button', { name: 'Supprimer mon compte' }).click()

    const dialog = page.getByRole('dialog', { name: 'Suppression du compte' })
    await expect(dialog).toBeVisible()
    return dialog
  }

  test('can cancel the deletion and keep the account', async ({
    page,
    signedInUser,
  }) => {
    const dialog = await openDeletionDialog(page)

    await dialog.getByRole('button', { name: 'Annuler' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByTestId('user-email-display')).toHaveText(
      signedInUser.email
    )
    await expect(page.getByTestId('my-space-button')).toBeVisible()
  })

  test('can delete the account, then is signed out and redirected home', async ({
    page,
  }) => {
    const dialog = await openDeletionDialog(page)

    await dialog
      .getByRole('button', { name: 'Confirmer la suppression' })
      .click()

    // The toast outlives the redirect: both pages share the layout holding it.
    await expect(
      page
        .getByRole('region', { name: /^Notifications/ })
        .getByRole('listitem')
        .filter({ hasText: 'Votre espace personnel a bien été supprimé' })
    ).toBeVisible()

    await expect(page).toHaveURL('/')
    // The header comes from the session: a replayed shell would still show the
    // logged-in menu.
    await expect(page.getByTestId('my-space-connexion-link')).toBeVisible()
  })
})
