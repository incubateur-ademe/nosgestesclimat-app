'use client'

import Trans from '@/components/translation/trans/TransClient'
import { captureClickFormNav } from '@/constants/tracking/trackers'
import Button from '@/design-system/buttons/Button'
import { getSimulationMode } from '@/helpers/server/model/simulations'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import {
  useOptionalSimulation,
  useRule,
  useSimulationWrites,
  useSimulator,
} from '@/publicodes-state'
import { useGotoNextQuestion } from '@/publicodes-state/hooks/useGotoNextQuestion/useGotoNextQuestion'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback } from 'react'

interface Props {
  question: DottedName
}

export default function DontKnowButton({ question }: Props) {
  const { t } = useClientTranslation()
  const { goToNextQuestion } = useGotoNextQuestion()
  const { foldQuestions } = useSimulationWrites()
  const simulator = useSimulator()
  const maybeSimulation = useOptionalSimulation()

  const simulationMode = getSimulationMode(maybeSimulation)
  const isSchoolMode = simulationMode === 'scolaire'

  const { isMissing } = useRule(question)

  const handleFoldWithDefaultValue = useCallback(() => {
    foldQuestions([question])
  }, [foldQuestions, question])

  const handleClick = () => {
    trackEvent(
      captureClickFormNav({
        actionType: 'passer',
        question,
        answer: simulator.getValue(question),
        // Dummy time for AB test
        timeSpentOnQuestion: 0,
      })
    )

    // Fold the step with the default value (skip behavior)
    handleFoldWithDefaultValue()

    goToNextQuestion()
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
