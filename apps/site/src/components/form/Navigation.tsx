'use client'

import Trans from '@/components/translation/trans/TransClient'
import {
  DEFAULT_FOCUS_ELEMENT_ID,
  QUESTION_DESCRIPTION_BUTTON_ID,
} from '@/constants/accessibility'
import { captureClickFormNav } from '@/constants/tracking/trackers'
import Button from '@/design-system/buttons/Button'
import Loader from '@/design-system/layout/Loader'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useElectricitySurvey } from '@/hooks/useElectricitySurvey'
import { useIframe } from '@/hooks/useIframe'
import { useMagicKey } from '@/hooks/useMagicKey'
import { useMealsSurvey } from '@/hooks/useMealsSurvey'
import logger from '@/logger/logger.browser'
import useAnswerDraft from '@/hooks/simulation/useAnswerDraft'
import {
  useAnswerEditor,
  useFormFlow,
} from '@/providers/form/FormFlowProvider'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { trackEvent } from '@/utils/analytics/trackEvent'
import { ErrorWithCode } from '@nosgestesclimat/core/lib/errors'
import { getFormNavigation } from '@nosgestesclimat/simulator'
import { cn } from 'cn'
import { useRouter } from 'next/navigation'
import type { MouseEvent } from 'react'
import { useCallback, useEffect, useMemo, useRef } from 'react'

type SubmitButtonKind = 'loading' | 'finish' | 'next'

function getSubmitButtonKind({
  isPending,
  isLastQuestion,
}: {
  isPending?: boolean
  isLastQuestion?: boolean
}): SubmitButtonKind {
  if (isPending) return 'loading'
  if (isLastQuestion) return 'finish'
  return 'next'
}

function SubmitButtonContent({ kind }: { kind: SubmitButtonKind }) {
  if (kind === 'loading') {
    return (
      <span data-testid="end-test-button">
        <Trans i18nKey="simulator.navigation.nextButton.loading">
          <Loader color="light" size="sm" className="mr-2" /> Terminer
        </Trans>
      </span>
    )
  }

  if (kind === 'finish') {
    return (
      <span data-testid="end-test-button">
        <Trans i18nKey="simulator.navigation.nextButton.finished">
          Terminer
        </Trans>
      </span>
    )
  }

  return (
    <span data-testid="next-question-button">
      <Trans i18nKey="simulator.navigation.nextButton.next">Suivant</Trans>{' '}
      <span aria-hidden>→</span>
    </span>
  )
}

export default function Navigation({
  onComplete = () => '',
  isPending,
}: {
  onComplete?: () => void
  isPending?: boolean
}) {
  const { t } = useClientTranslation()

  const router = useRouter()

  const { isIframe } = useIframe()

  const flow = useFormFlow()
  const answerEditor = useAnswerEditor()
  const simulator = useSimulator()
  const { currentQuestion: question, forgottenQuestions } = flow
  const answerDraft = useAnswerDraft(question)
  const { hasPrev, hasNext, canGoNext, goNext, goPrev } = useMemo(
    () => getFormNavigation(flow, answerDraft, answerEditor.commit),
    [flow, answerDraft, answerEditor]
  )

  const isLastQuestion = !hasNext

  // Temporary hook to remove after meals Posthog survey is closed
  const { captureMealsSurvey } = useMealsSurvey(question)

  // Temporary hook to remove after electricity Posthog survey is closed
  const { captureElectricitySurvey } = useElectricitySurvey()

  const hasForgottenQuestionsOnLastQuestion =
    isLastQuestion && forgottenQuestions.length > 0

  const { situation } = simulator
  useEffect(() => {
    if (hasForgottenQuestionsOnLastQuestion) {
      logger.error(
        new ErrorWithCode(
          'forgotten_questions',
          'Forgotten questions at the end of the test'
        ),
        {
          scope: 'site.interaction.testNavigation',
          forgottenQuestions,
          situation,
        }
      )
    }
    // One line per detection: the rest changes on every answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasForgottenQuestionsOnLastQuestion])

  const startTimeRef = useRef(0)

  useEffect(() => {
    startTimeRef.current = Date.now()
  }, [question])

  const handleMoveFocus = () => {
    setTimeout(() => {
      const focusedElement =
        document.getElementById(QUESTION_DESCRIPTION_BUTTON_ID) ??
        document.getElementById(DEFAULT_FOCUS_ELEMENT_ID) ??
        document.getElementById(`${DEFAULT_FOCUS_ELEMENT_ID}-0`)

      if (focusedElement) {
        focusedElement.focus()
      }
    })
  }

  const trackNextNavigation = useCallback(
    (timeSpentOnQuestion: number) => {
      if (!question) return
      trackEvent(
        captureClickFormNav({
          actionType: 'suivant',
          question,
          answer: simulator.getQuestion(question).value,
          timeSpentOnQuestion,
        })
      )
    },
    [question, simulator]
  )

  const trackPrevNavigation = useCallback(
    (timeSpentOnQuestion: number) => {
      if (!question) return
      trackEvent(
        captureClickFormNav({
          actionType: 'précédent',
          question,
          answer: simulator.getQuestion(question).value,
          timeSpentOnQuestion,
        })
      )
    },
    [question, simulator]
  )

  const handleGoToNextQuestion = useCallback(
    (e: KeyboardEvent | MouseEvent) => {
      e.preventDefault()

      const timeSpentOnQuestion = Date.now() - startTimeRef.current

      // Commit pending drafts before reading values for tracking and surveys.
      const step = goNext()

      captureMealsSurvey()

      captureElectricitySurvey()

      trackNextNavigation(timeSpentOnQuestion)

      handleMoveFocus()

      if (step.kind === 'end') {
        onComplete()
      }
    },
    [
      captureMealsSurvey,
      captureElectricitySurvey,
      trackNextNavigation,
      goNext,
      onComplete,
    ]
  )

  const handleGoToPrevQuestion = useCallback(
    (e: KeyboardEvent | MouseEvent) => {
      e.preventDefault()

      if (!hasPrev) {
        router.back()
        return
      }

      trackPrevNavigation(Date.now() - startTimeRef.current)

      goPrev()

      handleMoveFocus()
    },
    [hasPrev, trackPrevNavigation, goPrev, router]
  )

  useMagicKey({
    goToNextQuestion: handleGoToNextQuestion,
    isLastQuestion,
  })

  const submitButtonKind = getSubmitButtonKind({
    isPending,
    isLastQuestion,
  })

  const submitButtonTitle = {
    loading: t(
      'common.navigation.nextQuestion.loading.label',
      'Terminer le test et accéder à la page de résultats, chargement en cours'
    ),
    finish: t(
      'common.navigation.nextQuestion.finish.label',
      'Terminer le test et accéder à la page de résultats'
    ),
    next: t(
      'common.navigation.nextQuestion.next.label',
      'Aller à la question suivante'
    ),
  }[submitButtonKind]

  const submitButtonIsDisabled = isPending === true || !canGoNext

  if (!question) {
    return null
  }

  return (
    <div
      className={cn(
        'fixed right-0 bottom-0 left-0 z-50 min-h-16.5 bg-gray-100 py-3',
        isIframe &&
          'relative right-auto bottom-auto left-auto z-0 bg-transparent'
      )}>
      <div className="relative mx-auto flex w-full max-w-6xl justify-between gap-1 px-4 md:gap-4 lg:justify-start">
        <Button
          size="md"
          onClick={handleGoToPrevQuestion}
          disabled={isPending}
          variant="text"
          className="px-3"
          title={t(
            'common.navigation.previousButton.label',
            'Aller à la question précédente'
          )}>
          <span aria-hidden className="hidden md:inline">
            ←
          </span>
           {t('Précédent')}
        </Button>

        <Button
          color="primary"
          disabled={submitButtonIsDisabled}
          size="md"
          title={submitButtonTitle}
          onClick={handleGoToNextQuestion}
          className={cn(
            'p-3 text-sm',
            submitButtonKind === 'finish' &&
              !submitButtonIsDisabled &&
              'animate-bg-pulse hover:bg-primary-900! motion-reduce:animate-none'
          )}>
          <span
            className={cn(
              submitButtonKind === 'finish' &&
                !submitButtonIsDisabled &&
                'bg-rainbow animate-rainbow-fast bg-clip-text! text-transparent! duration-1000 motion-reduce:animate-none'
            )}
            key={submitButtonKind}>
            <SubmitButtonContent kind={submitButtonKind} />
          </span>
        </Button>
      </div>
    </div>
  )
}
