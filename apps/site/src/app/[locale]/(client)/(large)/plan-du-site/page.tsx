import { AUTHORIZED_FROM_SEARCH_PARAMS_VALUES } from '@/app/[locale]/(server)/(large)/(user-account)/(login)/_constants/search-params'
import Trans from '@/components/translation/trans/TransServer'
import {
  CONNEXION_PATH,
  INSCRIPTION_PATH,
  MON_ESPACE_PATH,
  SIMULATOR_PATH,
} from '@/constants/urls/paths'
import Title from '@/design-system/layout/Title'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { t } from '@/helpers/metadata/fakeMetadataT'
import { getCommonMetadata } from '@/helpers/metadata/getCommonMetadata'
import LinkList from './_components/LinkList'

export const generateMetadata = getCommonMetadata({
  title: t('Plan du site - Nos Gestes Climat'),
  description: t(
    'Retrouvez toutes les pages du site nosgestesclimat.fr pour calculer votre empreinte carbone.'
  ),
  alternates: {
    canonical: '/plan-du-site',
  },
})

export default async function PlanDuSitePage() {
  const { t } = await getServerTranslation()
  const links = {
    'Nos outils': {
      bilan: {
        title: t('Le test'),
        href: SIMULATOR_PATH,
      },
    },
    'Mobilisez votre entourage': {
      organisation: {
        title: t('Au sein de votre organisation'),
        href: '/organisations',
      },
    },
    'Votre espace': {
      monEspace: {
        title: t('Mon espace'),
        href: MON_ESPACE_PATH,
      },
      connexion: {
        title: t('Se connecter'),
        href: `${CONNEXION_PATH}?from=${AUTHORIZED_FROM_SEARCH_PARAMS_VALUES.sitemap}`,
      },
      inscription: {
        title: t('Créer un compte'),
        href: `${INSCRIPTION_PATH}?from=${AUTHORIZED_FROM_SEARCH_PARAMS_VALUES.sitemap}`,
      },
    },
    Informations: {
      Blog: {
        title: t('Blog'),
        href: '/blog',
      },
      thematicLandingPagesAlimentation: {
        title: t("L'empreinte carbone de l'alimentation"),
        href: '/themes/empreinte-carbone-alimentation',
      },
      thematicLandingPagesTransport: {
        title: t("L'empreinte carbone du transport"),
        href: '/themes/empreinte-carbone-transport',
      },
      thematicLandingPagesLogement: {
        title: t("L'empreinte carbone du logement"),
        href: '/themes/empreinte-carbone-logement',
      },
      nouveautes: {
        title: t('Nouveautés'),
        href: '/nouveautes',
      },
      aPropos: {
        title: t('À propos'),
        href: '/a-propos',
      },
      contact: {
        title: t('Contact'),
        href: '/contact',
      },
      legalMentions: {
        title: t('Mentions légales'),
        href: '/mentions-legales',
      },
      legalMentionsBaseEmpreinte: {
        title: t('Conditions d’utilisation des données « Base Empreinte »'),
        href: '/mentions-legales-base-empreinte',
      },
      privacyPolicy: {
        title: t('Politique de confidentialité'),
        href: '/politique-de-confidentialite',
      },
      partenaires: {
        title: t('Partenaires'),
        href: '/partenaires',
      },
      faq: {
        title: t('FAQ'),
        href: '/questions-frequentes',
      },
      stats: {
        title: t('Statistiques'),
        href: '/stats',
      },
    },
    Documentations: {
      documentation: {
        title: t('Documentation'),
        href: '/documentation',
      },
    },
  }

  return (
    <div data-testid="plan-links" className="mb-12">
      <Title>
        <Trans i18nKey="publicodes.planDuSite.title">Plan du site</Trans>
      </Title>

      <section className="mb-2">
        <h2 data-testid="plan-outils-title">
          <Trans>Nos outils</Trans>
        </h2>
        <LinkList entries={links['Nos outils']} />
      </section>

      <section className="mb-2">
        <h2>
          <Trans>Mobilisez votre entourage</Trans>
        </h2>
        <LinkList entries={links['Mobilisez votre entourage']} />
      </section>

      <section className="mb-2">
        <h2>
          <Trans>Informations</Trans>
        </h2>
        <LinkList entries={links.Informations} />
      </section>

      <section className="mb-2">
        <h2>
          <Trans>Documentations</Trans>
        </h2>
        <LinkList entries={links.Documentations} />
      </section>
    </div>
  )
}
