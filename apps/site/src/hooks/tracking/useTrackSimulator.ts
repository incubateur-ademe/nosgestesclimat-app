import { useCookieManagement } from '@/components/cookies/useCookieManagement'
import {
  gtmSimulationCompleted,
  gtmSimulationStarted,
} from '@/constants/tracking/gtmEvents'
import {
  captureSimulationCompleted,
  captureSimulationFirstQuestionSeen,
  captureSimulationStarted,
} from '@/constants/tracking/trackers'
import { useFormFlow } from '@/providers/form/FormFlowProvider'
import { useSimulationMeta } from '@/providers/SimulationMetaProvider'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { trackEvent } from '@/utils/analytics/trackEvent'
import { trackGTMEvent } from '@/utils/analytics/trackGTMEvent'
import {
  getIsEventTracked,
  markAsEventTracked,
} from '@/utils/analytics/trackUniqueEvent'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { useEffect } from 'react'
import { useTrackTimeOnSimulation } from './useTrackTimeOnSimulation'

const FIRST_QUESTION_SEEN = 'first_question_seen'
const FIRST_QUESTION_ANSWERED = 'first_question_answered'
const TEST_COMPLETED = 'test_completed'

export function useTrackSimulator() {
  const { id: simulationId } = useSimulationMeta()

  const { foldedQuestions, remainingQuestions } = useFormFlow()

  const { status, foldedSteps, situation, getNumericValue } = useSimulator()

  const { cookieState } = useCookieManagement()

  const { trackTimeOnSimulation } = useTrackTimeOnSimulation()

  // Track users that have seen the first question
  useEffect(() => {
    if (
      status === 'not_started' &&
      foldedSteps.length === 0 &&
      !getIsEventTracked(FIRST_QUESTION_SEEN, simulationId)
    ) {
      trackEvent(
        captureSimulationFirstQuestionSeen({
          question: remainingQuestions[0],
        })
      )

      markAsEventTracked(FIRST_QUESTION_SEEN, simulationId)
    }
  }, [remainingQuestions, status, foldedSteps, simulationId])

  // Track users that have answered at first question
  useEffect(() => {
    if (
      status !== 'not_started' &&
      foldedSteps.length === 1 &&
      !getIsEventTracked(FIRST_QUESTION_ANSWERED, simulationId)
    ) {
      // Track GTM event if available
      if (cookieState.googleTag === 'accepted') {
        trackGTMEvent(gtmSimulationStarted)
      }

      trackEvent(
        captureSimulationStarted({
          question: foldedQuestions[foldedQuestions.length - 1],
        })
      )

      markAsEventTracked(FIRST_QUESTION_ANSWERED, simulationId)
    }
  }, [foldedQuestions, status, foldedSteps, simulationId, cookieState])

  useEffect(() => {
    if (
      isSimulationCompleted({ status }) &&
      !getIsEventTracked(TEST_COMPLETED, simulationId)
    ) {
      const timeSpentOnSimulation = trackTimeOnSimulation()

      // Track GTM event if available
      if (cookieState.googleTag === 'accepted') {
        trackGTMEvent(gtmSimulationCompleted)
      }

      trackEvent(
        captureSimulationCompleted({
          bilanCarbone: getNumericValue('bilan'),
          bilanEau: getNumericValue('bilan', 'eau'),
          // Lunches and dinners footprint, measured by the meals question A/B test
          bilanRepas: getNumericValue('alimentation . déjeuner et dîner'),
          timeSpentOnSimulation,
          simulationId:
            cookieState.posthog === 'accepted' ? simulationId : undefined,
          age:
            (situation['profil . âge'] as string | undefined) ?? 'non défini',
          location:
            (situation['logement . lieu de vie'] as string | undefined) ??
            'non défini',
        })
      )

      markAsEventTracked(TEST_COMPLETED, simulationId)
    }
  }, [
    status,
    trackTimeOnSimulation,
    getNumericValue,
    simulationId,
    cookieState,
    situation,
  ])
}
