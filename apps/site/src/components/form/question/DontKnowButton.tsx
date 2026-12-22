'use client'

import Trans from '@/components/translation/trans/TransClient'
import { captureClickFormNav } from '@/constants/tracking/trackers'
import Button from '@/design-system/buttons/Button'
import { getSimulationMode } from '@/helpers/server/model/simulations'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useFormFlow } from '@/providers/form/FormFlowProvider'
import { useOptionalSimulationMeta } from '@/providers/SimulationMetaProvider'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'

interface Props {
  question: DottedName
  isMissing: boolean
  value: NodeValue
  onBeforeSkip?: () => void
}

export default function DontKnowButton({
  question,
  isMissing,
  value,
  onBeforeSkip,
}: Props) {
  const { t } = useClientTranslation()
  const { skip } = useFormFlow()
  const simulationMeta = useOptionalSimulationMeta()

  const simulationMode = getSimulationMode(simulationMeta)
  const isSchoolMode = simulationMode === 'scolaire'

  const handleClick = () => {
    trackEvent(
      captureClickFormNav({
        actionType: 'passer',
        question,
        answer: value,
        // Dummy time for AB test
        timeSpentOnQuestion: 0,
      })
    )

    onBeforeSkip?.()
    skip()
  }

  return (
    <div className="mt-4 mb-4 flex flex-col items-start gap-4 md:flex-row">
      <Button
        onClick={handleClick}
        className="dark text-sm!"
        variant="filled"
        disabled={!isMissing}
        data-testid="skip-question-button"
        aria-label={t(
          'common.navigation.nextQuestion.dontKnow.title',
          'Je ne sais pas répondre, passer et aller à la question suivante'
        )}>
        <Trans i18nKey="simulator.dontKnow.button.label">
          Je ne sais pas répondre
        </Trans>
      </Button>

      <p className="text-primary-600 w-80 max-w-full text-sm">
        {isSchoolMode ? (
          <Trans i18nKey="simulator.dontKnow.button.reassuranceYouth">
            Pas d'inquiétude, on prend des données moyennes pour garder les
            résultats fiables.
          </Trans>
        ) : (
          <Trans i18nKey="simulator.dontKnow.button.reassurance">
            Pas d'inquiétude : nous utiliserons des données moyennes, le
            résultat reste fiable
          </Trans>
        )}
      </p>
    </div>
  )
}
