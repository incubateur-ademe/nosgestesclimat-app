import Trans from '@/components/translation/trans/TransServer'
import { noIndexObject } from '@/constants/metadata'
import {
  EMAIL_PAGE_PATH,
  END_PAGE_PATH,
  PRE_RESULT_PATH,
  SIMULATOR_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { t } from '@/helpers/metadata/fakeMetadataT'
import { getCommonMetadata } from '@/helpers/metadata/getCommonMetadata'
import { getUserSession } from '@/services/auth/get-user-session'
import { getCurrentSimulation } from '@/services/simulations/get-current-simulation'
import { getSimulationComputationStatus } from '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { findSimulationResultGroup } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { redirect } from 'next/navigation'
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
  const user = await getUserSession()
  if (!user) {
    redirect(START_SIMULATION_PATH)
  }

  const currentSimulation = await getCurrentSimulation()
  if (!currentSimulation) {
    redirect(START_SIMULATION_PATH)
  }
  if (!isSimulationCompleted(currentSimulation)) {
    redirect(SIMULATOR_PATH)
  }

  const [computationStatus, resultGroup] = await Promise.all([
    getSimulationComputationStatus({
      simulationId: currentSimulation.id,
      userId: user.id,
    }),
    user.isAuth
      ? Promise.resolve(null)
      : findSimulationResultGroup({ id: currentSimulation.id }),
  ])

  const nextHref =
    !user.isAuth && resultGroup ? EMAIL_PAGE_PATH : END_PAGE_PATH

  return (
    <div className="mt-6 md:mt-10">
      <h1
        data-testid="pre-result-title"
        className="mb-6 text-lg md:text-2xl">
        <Trans i18nKey="simulator.preResult.title">
          Calcul de votre empreinte en cours
        </Trans>
      </h1>
      <PreResultNextButton
        simulationId={currentSimulation.id}
        initialStatus={computationStatus}
        nextHref={nextHref}
      />
    </div>
  )
}
