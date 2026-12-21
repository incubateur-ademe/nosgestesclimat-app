import Trans from '@/components/translation/trans/TransServer'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import { waitForSimulationComputation } from '@/services/simulations/wait-for-simulation-computation'

interface Props {
  simulationId: string
  nextHref: string
}

export default async function PreResultNextButton({
  simulationId,
  nextHref,
}: Props) {
  await waitForSimulationComputation(simulationId)

  return (
    <ButtonLink
      href={nextHref}
      color="primary"
      size="md"
      showLoadingOnClick
      className="p-3 text-sm"
      data-testid="pre-result-next-button">
      <Trans i18nKey="simulator.navigation.nextButton.next">Suivant</Trans>{' '}
      <span aria-hidden>→</span>
    </ButtonLink>
  )
}
