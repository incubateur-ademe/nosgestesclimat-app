import IframeDataShareModal from '@/components/iframe/IframeDataShareModal'
import CarbonFootprintResults from '@/components/results/carbonFootprint/CarbonFootprintResults'
import { noIndexObject } from '@/constants/metadata'
import { MON_ESPACE_RESULTS_DETAIL_PATH } from '@/constants/urls/paths'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { getMetadataObject } from '@/helpers/metadata/getMetadataObject'
import { getGroupDisplayInfo } from '@/helpers/server/model/utils/getGroupDisplayInfo'
import type { Locale } from '@/i18nConfig'
import _logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import { getLatestSimulationResult } from '@/services/simulations/get-latest-simulation-result'
import type { DefaultPageProps } from '@/types'
import { canRefineSimulation } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { redirect } from 'next/navigation'
import FootprintUpdatedBanner from './_components/FootprintUpdatedBanner'
import RefineFootprintCta from './_components/RefineFootprintCta'

export async function generateMetadata({ params }: DefaultPageProps) {
  const { locale } = await params
  const { t } = await getServerTranslation()

  return getMetadataObject({
    locale,
    title: t(
      'endpage.meta.title.carbon',
      'Mon empreinte carbone - Nos Gestes Climat'
    ),
    description: t(
      "Vos résultats de tests de notre calculateur d'empreinte carbone."
    ),
    alternates: {
      canonical: '/fin',
    },
    robots: noIndexObject,
  })
}

export default async function FinPage({
  params,
  searchParams,
}: PageProps<'/[locale]/fin'>) {
  const { locale } = await params
  const { sid } = await searchParams
  const logger = _logger.child({ scope: 'site.view.page' })

  // Legacy feature, allowed to load a simulation data by passing an sid param in the URL, used in transactionnal e-mailing
  if (sid) {
    logger.info('sid found in URL, redirecting to mon-espace')
    redirect(
      MON_ESPACE_RESULTS_DETAIL_PATH.replace(':simulationId', sid as string)
    )
  }

  const user = await getUserSession()
  if (!user) {
    logger.warn('No session found in cookies, redirecting to the home page')
    redirect('/')
  }

  const result = await getLatestSimulationResult({
    withTendency: user.isAuth,
    locale: locale as Locale,
  })

  const updateBanner =
    result.simulation.status === 'full_result_seen' ? (
      <FootprintUpdatedBanner
        simulationId={result.simulation.id}
        currentBilan={result.simulation.computedResults.carbone.bilan}
      />
    ) : undefined

  const refineCta = canRefineSimulation(result.simulation) ? (
    <RefineFootprintCta
      simulationId={result.simulation.id}
      isResuming={result.simulation.status === 'answering_minor_questions'}
    />
  ) : undefined

  return (
    <>
      <CarbonFootprintResults
        computedResults={result.simulation.computedResults}
        footprintSources={result.footprintSources}
        locale={locale as Locale}
        tendency={result.tendency ?? undefined}
        hasPreviousSimulation={result.tendency !== null}
        group={result.group ? getGroupDisplayInfo(result.group) : null}
        updateBanner={updateBanner}
        refineCta={refineCta}
      />

      <IframeDataShareModal
        computedResults={result.simulation.computedResults}
      />
    </>
  )
}
