import { ClientLayout } from '@/components/layout/ClientLayout'
import CurrentSimulationTracker from '@/components/tracking/CurrentSimulationTracker'
import LocalisationBanner from '@/components/translation/LocalisationBanner'
import type { Locale } from '@/i18nConfig'
import FormFlowProvider from '@/providers/form/FormFlowProvider'
import { SimulationMetaProvider } from '@/providers/SimulationMetaProvider'
import SimulatorProvider from '@/providers/simulator/SimulatorProvider'
import { getQuestionSelectionForStatus } from '@nosgestesclimat/simulator'
import { getSimulationLayoutData } from './_actions/get-simulation-layout-data'

export default async function SimulationLayout({
  children,
  params,
}: LayoutProps<'/[locale]/simulateur'>) {
  const { locale } = await params
  const { user, currentSimulation, rules, model } =
    await getSimulationLayoutData(locale as Locale)
  const questionSelection = getQuestionSelectionForStatus(
    currentSimulation.status
  )
  const phaseKey =
    currentSimulation.status === 'answering_minor_questions' ? 'minor' : 'major'

  return (
    <ClientLayout
      skipLinksDisplayed={new Set(['main', 'footer'])}
      locale={locale}
      userSession={user}>
      <CurrentSimulationTracker currentSimulation={currentSimulation} />
      {/* Keyed by simulation id and phase so starting a new simulation or entering minor questions remounts simulator and flow state. */}
      <SimulationMetaProvider
        id={currentSimulation.id}
        model={currentSimulation.model}
        initialBilan={currentSimulation.computedResults.carbone.bilan}>
        <SimulatorProvider
          key={`${currentSimulation.id}-${phaseKey}`}
          rules={rules}
          initialState={currentSimulation}
          questionSelection={questionSelection}>
          {model && <LocalisationBanner model={model} />}
          <FormFlowProvider initialStatus={currentSimulation.status}>
            {children}
          </FormFlowProvider>
        </SimulatorProvider>
      </SimulationMetaProvider>
    </ClientLayout>
  )
}
