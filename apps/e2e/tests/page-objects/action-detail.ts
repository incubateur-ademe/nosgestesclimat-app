import type { Page } from '@playwright/test'

/**
 * The detail page of an action (/actions/<themeSlug>/<slug>?from=…).
 * Personalized to the visitor's last finished simulation when there is one:
 * impact line, floating commitment bar, and assessed cross-sell cards.
 *
 * The site has no test ids there: the locators rely on accessible roles and
 * names.
 */
export class ActionDetail {
  constructor(public readonly page: Page) {}

  /** The page of an action opened from a page of the site (`from`). */
  static url(
    { slug, theme }: { slug: string; theme: { slug: string } },
    from: 'index' | 'mes-suggestions' | 'mon-plan'
  ) {
    return `/actions/${theme.slug}/${slug}?from=${from}`
  }

  /** « ← Retour »: back to the page named by the `from` search param. */
  goBackLink() {
    return this.page.getByRole('link', { name: '← Retour', exact: true })
  }

  /**
   * The page header: theme, title (h1) and, when the impact is numeric, the
   * « Jusqu'à … CO₂e/an sur votre empreinte » line. Not a landmark (it sits
   * in main), hence the tag.
   */
  header() {
    return this.page.getByRole('main').locator('header')
  }

  title() {
    return this.page.getByRole('heading', { level: 1 })
  }

  /**
   * « Je comprends l'enjeu »: the only content section every action has
   * (« J'agis », « J'y gagne » and « À découvrir aussi » are optional).
   */
  understandSection() {
    return this.page.locator('section').filter({
      has: this.page.getByRole('heading', {
        level: 2,
        name: "Je comprends l'enjeu",
        exact: true,
      }),
    })
  }

  /**
   * « Découvrez d'autres actions pour réduire votre empreinte »: the carousel
   * of the other actions of the same theme. Its cards carry their own
   * « Ajouter à mon plan » buttons.
   */
  otherThemeActionsSection() {
    return this.page.getByRole('region', {
      name: 'Découvrez d’autres actions pour réduire votre empreinte',
      exact: true,
    })
  }

  otherThemeActionCards() {
    return this.otherThemeActionsSection().getByRole('article')
  }

  otherThemeActionCard(title: string) {
    return this.otherThemeActionCards().filter({
      has: this.page.getByRole('heading', { name: title, exact: true }),
    })
  }

  /**
   * The floating commitment bar, fixed at the bottom of the screen. Only
   * rendered when the action is assessed for the visitor. It comes last in
   * the page, after the cross-sell cards, whose buttons have the same names:
   * hence the locators below, scoped to the bar.
   */
  commitmentBar() {
    return this.page.getByRole('region', {
      name: 'Ajouter cette action à mon plan',
      exact: true,
    })
  }

  /** The bar's commit button (« Ajouter à mon plan »). */
  commitmentButton() {
    return this.commitmentBar().getByRole('button', {
      name: 'Ajouter à mon plan',
      exact: true,
    })
  }

  /**
   * The bar's button once committed (« Ajouté »): clicking it again abandons
   * the commitment.
   */
  committedButton() {
    return this.commitmentBar().getByRole('button', {
      name: "Ajouté, cliquer à nouveau pour retirer l'action de votre plan",
      exact: true,
    })
  }
}
