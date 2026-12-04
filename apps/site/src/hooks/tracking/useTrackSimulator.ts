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
import {
  useCurrentSimulation,
  useEngine,
  useFormState,
} from '@/publicodes-state'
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
  const currentSimulation = useCurrentSimulation()
  const simulationId = currentSimulation.id

  const { relevantAnsweredQuestions, remainingQuestions } = useFormState()

  const { status, foldedSteps, situation } = currentSimulation

  const { cookieState } = useCookieManagement()

  const simulator = useEngine()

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
          question:
            relevantAnsweredQuestions[relevantAnsweredQuestions.length - 1],
        })
      )

      markAsEventTracked(FIRST_QUESTION_ANSWERED, simulationId)
    }
  }, [
    relevantAnsweredQuestions,
    status,
    foldedSteps,
    simulationId,
    currentSimulation,
    cookieState,
  ])

  useEffect(() => {
    if (
      isSimulationCompleted(currentSimulation) &&
      !getIsEventTracked(TEST_COMPLETED, simulationId)
    ) {
      const timeSpentOnSimulation = trackTimeOnSimulation()

      // Track GTM event if available
      if (cookieState.googleTag === 'accepted') {
        trackGTMEvent(gtmSimulationCompleted)
      }

      trackEvent(
        captureSimulationCompleted({
          bilanCarbone: simulator?.getNumericValue('bilan') ?? 0,
          bilanEau: simulator?.getNumericValue('bilan', 'eau') ?? 0,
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
    simulator,
    simulationId,
    currentSimulation,
    cookieState,
    situation,
  ])
}
