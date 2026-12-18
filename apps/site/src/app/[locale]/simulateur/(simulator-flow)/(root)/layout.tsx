import { ClientLayout } from '@/components/layout/ClientLayout'
import LocalisationBanner from '@/components/translation/LocalisationBanner'
import {
  END_PAGE_PATH,
  PRE_RESULT_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getCachedRules } from '@/helpers/modelFetching/getCachedRules'
import { getUserSession } from '@/services/auth/get-user-session'

import CurrentSimulationTracker from '@/components/tracking/CurrentSimulationTracker'
import { parseModel } from '@/helpers/server/model/models'
import type { Locale } from '@/i18nConfig'
import logger from '@/logger/logger.server'
import FormFlowProvider from '@/providers/form/FormFlowProvider'
import { SimulationMetaProvider } from '@/providers/SimulationMetaProvider'
import SimulatorProvider from '@/providers/simulator/SimulatorProvider'
import { getCurrentSimulation } from '@/services/simulations/get-current-simulation'
import { getSimulationComputationStatus } from '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service'
import { isSimulationComputationInProgress } from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { redirect } from 'next/navigation'

export default async function SimulationLayout({
  children,
  params,
}: LayoutProps<'/[locale]/simulateur'>) {
  const { locale } = await params

  const user = await getUserSession()
  if (!user) {
    redirect(START_SIMULATION_PATH)
  }

  const currentSimulation = await getCurrentSimulation()
  if (!currentSimulation) {
    // Warn, without an `Error`: no stack is needed, the `scope` below names
    // the view this happened in.
    logger.warn('No current simulation, redirecting to the start page', {
      scope: 'site.view.simulationLayout',
    })
    redirect(START_SIMULATION_PATH)
  }
  if (isSimulationCompleted(currentSimulation)) {
    const computationStatus = await getSimulationComputationStatus({
      simulationId: currentSimulation.id,
      userId: user.id,
    })
    redirect(
      isSimulationComputationInProgress(computationStatus)
        ? PRE_RESULT_PATH
        : END_PAGE_PATH
    )
  }

  const rules = await getCachedRules({
    modelStr: currentSimulation.model,
    locale: locale as Locale,
  })
  const model = parseModel(currentSimulation.model)
  return (
    <ClientLayout
      skipLinksDisplayed={new Set(['main', 'footer'])}
      locale={locale}
      userSession={user}>
      <CurrentSimulationTracker currentSimulation={currentSimulation} />
      {/* Keyed by simulation id so starting a new simulation remounts simulator and flow state. */}
      <SimulationMetaProvider
        id={currentSimulation.id}
        model={currentSimulation.model}>
        <SimulatorProvider
          key={currentSimulation.id}
          rules={rules}
          initialState={currentSimulation}>
          {model && <LocalisationBanner model={model} />}
          <FormFlowProvider initialStatus={currentSimulation.status}>
            {children}
          </FormFlowProvider>
        </SimulatorProvider>
      </SimulationMetaProvider>
    </ClientLayout>
  )
}
