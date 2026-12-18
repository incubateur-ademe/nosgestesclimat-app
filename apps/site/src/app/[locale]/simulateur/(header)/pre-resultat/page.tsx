import Trans from '@/components/translation/trans/TransServer'
import { noIndexObject } from '@/constants/metadata'
import { PRE_RESULT_PATH } from '@/constants/urls/paths'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import { t } from '@/helpers/metadata/fakeMetadataT'
import { getCommonMetadata } from '@/helpers/metadata/getCommonMetadata'
import { Suspense } from 'react'
import { getPreResultPageData } from './_actions/get-pre-result-page-data'
import PreResultNextButton from './_components/PreResultNextButton'

export const generateMetadata = getCommonMetadata({
  title: t('Calcul de votre empreinte - Nos Gestes Climat'),
  description: t(
    "Vos résultats de tests de notre calculateur d'empreinte carbone."
  ),
  alternates: { canonical: PRE_RESULT_PATH },
  robots: noIndexObject,
})

export default async function PreResultPage() {
  const { simulationId, isComputing, nextHref } = await getPreResultPageData()

  return (
    <div className="mt-6 md:mt-10">
      <h1 data-testid="pre-result-title" className="mb-6 text-lg md:text-2xl">
        <Trans i18nKey="simulator.preResult.title">
          Calcul de votre empreinte en cours
        </Trans>
      </h1>
      {isComputing ? (
        <Suspense
          fallback={
            <ButtonLink
              href={nextHref}
              loading
              prefetch={false}
              data-testid="pre-result-next-button">
              <Trans i18nKey="simulator.preResult.nextButton">Suivant</Trans>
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
          showLoadingOnClick
          data-testid="pre-result-next-button">
          <Trans i18nKey="simulator.preResult.nextButton">Suivant</Trans>
        </ButtonLink>
      )}
    </div>
  )
}
