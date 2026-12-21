import { expect, test } from '../local/fixtures'

test('has a start button', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('main-cta').first()).toBeVisible()
})

test('redirects the former water footprint landing page to the home', async ({
  page,
}) => {
  await page.goto('/empreinte-eau')
  await expect(page).toHaveURL('/')
})
