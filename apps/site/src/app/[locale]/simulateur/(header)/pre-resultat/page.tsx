import CheckCircleIcon from '@/components/icons/status/CheckCircleIcon'
import Trans from '@/components/translation/trans/TransServer'
import { noIndexObject } from '@/constants/metadata'
import { PRE_RESULT_PATH } from '@/constants/urls/paths'
import Button from '@/design-system/buttons/Button'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { getMetadataObject } from '@/helpers/metadata/getMetadataObject'
import type { DefaultPageProps } from '@/types'
import { Suspense } from 'react'
import { getPreResultPageData } from './_actions/get-pre-result-page-data'
import PreResultNextButton from './_components/PreResultNextButton'

export async function generateMetadata({ params }: DefaultPageProps) {
  const { locale } = await params
  const { t } = await getServerTranslation()

  return getMetadataObject({
    locale,
    title: t(
      'simulator.preResult.meta.title',
      'Calcul de votre empreinte - Nos Gestes Climat'
    ),
    description: t(
      "Vos résultats de tests de notre calculateur d'empreinte carbone."
    ),
    alternates: { canonical: PRE_RESULT_PATH },
    robots: noIndexObject,
  })
}

// Temporary mock data until the percentages are derived from the model.
const MOCK_SHARE = {
  answers: 83,
  estimated: 15,
  unaddressed: 2,
} as const

export default async function PreResultPage() {
  const { simulationId, isComputing, nextHref } = await getPreResultPageData()

  return (
    <>
      <div className="mx-auto flex w-full max-w-166 flex-col items-center pt-4 pb-32 md:pt-10 md:pb-40">
        <CheckCircleIcon className="fill-primary-600 mb-4 size-10 md:mb-6 md:size-12" />

        <h1
          data-testid="pre-result-title"
          className="mb-3 text-center text-2xl font-bold md:mb-4 md:text-3xl">
          <Trans i18nKey="simulator.preResult.title">
            Merci pour vos réponses !
          </Trans>
        </h1>

        <p className="mb-6 max-w-md text-center text-base md:mb-10 md:text-lg">
          <Trans i18nKey="simulator.preResult.subtitle">
            Nous avons pu calculer ce qui pèse le plus lourd dans votre
            empreinte carbone.
          </Trans>
        </p>

        <div className="flex w-full flex-col gap-4">
          <section className="rounded-lg border border-slate-300 bg-white p-4">
            <p className="text-base md:text-lg">
              <Trans
                i18nKey="simulator.preResult.calculatedShare"
                values={{ percentage: MOCK_SHARE.answers }}>
                <strong className="text-primary-600 font-bold">
                  {'{{percentage}} %'}
                </strong>{' '}
                de votre empreinte est calculée à partir de vos réponses
              </Trans>
            </p>

            <div
              aria-hidden
              className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full">
              <div
                className="bg-primary-700"
                style={{ width: `${MOCK_SHARE.answers}%` }}
              />
              <div
                className="bg-secondary-700"
                style={{ width: `${MOCK_SHARE.estimated}%` }}
              />
              <div
                className="bg-primary-200"
                style={{ width: `${MOCK_SHARE.unaddressed}%` }}
              />
            </div>

            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm md:text-base">
              <li className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="bg-primary-700 size-3.5 shrink-0 rounded-full"
                />
                <Trans
                  i18nKey="simulator.preResult.legend.answers"
                  values={{ percentage: MOCK_SHARE.answers }}>
                  Vos réponses <strong>{'{{percentage}}%'}</strong>
                </Trans>
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="bg-secondary-700 size-3.5 shrink-0 rounded-full"
                />
                <Trans
                  i18nKey="simulator.preResult.legend.estimated"
                  values={{ percentage: MOCK_SHARE.estimated }}>
                  Estimé pour vous <strong>{'{{percentage}}%'}</strong>
                </Trans>
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="border-primary-600 bg-primary-200 size-3.5 shrink-0 rounded-full border"
                />
                <Trans i18nKey="simulator.preResult.legend.unaddressed">
                  Sujets non abordés
                </Trans>
              </li>
            </ul>
          </section>

          <section className="bg-secondary-50 rounded-lg border border-slate-300 p-4">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold md:text-lg">
              <span
                aria-hidden
                className="bg-secondary-700 size-3.5 shrink-0 rounded-full"
              />
              <Trans i18nKey="simulator.preResult.estimated.title">
                Ce qu’on a estimé pour vous
              </Trans>
            </h2>

            <p className="text-base leading-relaxed">
              <Trans i18nKey="simulator.preResult.estimated.description">
                Vacances, boissons, déchets... Ces sujets{' '}
                <strong>pèsent moins lourd</strong>, on a donc utilisé une{' '}
                <strong>valeur moyenne</strong>. Vous pourrez les préciser après
                vos résultats.
              </Trans>
            </p>
          </section>

          <section className="bg-primary-50 rounded-lg border border-slate-300 p-4">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold md:text-lg">
              <span
                aria-hidden
                className="border-primary-600 bg-primary-200 size-3.5 shrink-0 rounded-full border"
              />
              <Trans i18nKey="simulator.preResult.unaddressed.title">
                Ce qu’on ne vous a pas demandé
              </Trans>
            </h2>

            <p className="text-base leading-relaxed">
              <Trans i18nKey="simulator.preResult.unaddressed.description">
                Nous vous avons posé les <strong>questions essentielles</strong>{' '}
                pour calculer votre empreinte. Potager, streaming, vapotage...
                beaucoup d’autres sujets <strong>pèsent très peu</strong> ou
                sont déjà comptés ailleurs : c’est pour cela que nous ne les
                avons pas abordés.
              </Trans>
            </p>
          </section>
        </div>
      </div>

      <div className="fixed right-0 bottom-0 left-0 z-50 bg-blue-50 px-4 py-4 md:py-6">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 md:gap-8 lg:justify-start">
          <Button size="md" variant="text" disabled className="px-3">
            <span aria-hidden className="hidden md:inline">
              ←
            </span>
            &nbsp;
            <Trans i18nKey="common.previous">Précédent</Trans>
          </Button>

          {isComputing ? (
            <Suspense
              fallback={
                <ButtonLink
                  href={nextHref}
                  color="primary"
                  size="md"
                  loading
                  prefetch={false}
                  className="p-3 text-sm"
                  data-testid="pre-result-next-button">
                  <Trans i18nKey="simulator.navigation.nextButton.next">
                    Suivant
                  </Trans>{' '}
                  <span aria-hidden>→</span>
                </ButtonLink>
              }>
              <PreResultNextButton
                simulationId={simulationId}
                nextHref={nextHref}
              />
            </Suspense>
          ) : (
            <ButtonLink
              href={nextHref}
              color="primary"
              size="md"
              showLoadingOnClick
              className="p-3 text-sm"
              data-testid="pre-result-next-button">
              <Trans i18nKey="simulator.navigation.nextButton.next">
                Suivant
              </Trans>{' '}
              <span aria-hidden>→</span>
            </ButtonLink>
          )}
        </div>
      </div>
    </>
  )
}
