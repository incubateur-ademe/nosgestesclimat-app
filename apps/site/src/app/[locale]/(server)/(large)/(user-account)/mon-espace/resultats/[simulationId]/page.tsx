import CarbonFootprintResults from '@/components/results/carbonFootprint/CarbonFootprintResults'
import FootprintsLinks from '@/components/results/FootprintsLinks'
import {
  MON_ESPACE_RESULTS_DETAIL_PATH,
  MON_ESPACE_RESULTS_PATH,
} from '@/constants/urls/paths'
import Breadcrumbs from '@/design-system/layout/Breadcrumbs'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { buildAlternates } from '@/helpers/metadata/getMetadataObject'
import { getGroupDisplayInfo } from '@/helpers/server/model/utils/getGroupDisplayInfo'
import { getSimulationResult } from '@/services/simulations/get-simulation-result'
import type { DefaultPageProps } from '@/types'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: DefaultPageProps<{
  params: { locale: string; simulationId: string }
}>): Promise<Metadata> {
  const { locale, simulationId } = await params

  return {
    alternates: buildAlternates({
      locale,
      canonical: `/mon-espace/resultats/${simulationId}`,
    }),
  }
}

export default async function DetailledResultsPage({
  params,
}: DefaultPageProps<{ params: { locale: string; simulationId: string } }>) {
  const { simulationId, locale } = await params

  const { t } = await getServerTranslation()

  const simulationResult = await getSimulationResult(simulationId, locale)

  return (
    <>
      <Breadcrumbs
        items={[
          {
            href: MON_ESPACE_RESULTS_PATH,
            label: t(
              'mon-espace.resultsDetail.breadcrumb.results',
              'Mes résultats'
            ),
          },
          {
            href: MON_ESPACE_RESULTS_DETAIL_PATH.replace(
              ':simulationId',
              simulationId
            ),
            label: t(
              'mon-espace.resultsDetail.breadcrumb.resultDetail',
              'Détail des résultats'
            ),
            isActive: true,
          },
        ]}
      />

      <FootprintsLinks
        currentPage="carbone"
        basePathname={`${MON_ESPACE_RESULTS_PATH}/resultats/${simulationId}`}
      />

      <CarbonFootprintResults
        computedResults={simulationResult.simulation.computedResults}
        footprintSources={simulationResult.footprintSources}
        locale={locale}
        hideSaveBlock
        group={
          simulationResult.group
            ? getGroupDisplayInfo(simulationResult.group)
            : null
        }
        trackingContext={{ from: 'result_page', displayMode: 'page' }}
      />
    </>
  )
}
