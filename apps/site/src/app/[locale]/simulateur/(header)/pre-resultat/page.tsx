import Trans from '@/components/translation/trans/TransServer'
import { noIndexObject } from '@/constants/metadata'
import { PRE_RESULT_PATH } from '@/constants/urls/paths'
import { t } from '@/helpers/metadata/fakeMetadataT'
import { getCommonMetadata } from '@/helpers/metadata/getCommonMetadata'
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
  const { simulationId, computationStatus, nextHref } =
    await getPreResultPageData()

  return (
    <div className="mt-6 md:mt-10">
      <h1 data-testid="pre-result-title" className="mb-6 text-lg md:text-2xl">
        <Trans i18nKey="simulator.preResult.title">
          Calcul de votre empreinte en cours
        </Trans>
      </h1>
      <PreResultNextButton
        simulationId={simulationId}
        initialStatus={computationStatus}
        nextHref={nextHref}
      />
    </div>
  )
}
