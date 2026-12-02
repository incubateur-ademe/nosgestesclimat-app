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
import { useIframe } from '@/hooks/useIframe'
import { useIsDisabledByBounds } from '@/hooks/useIsDisabledByBounds'
import { useMagicKey } from '@/hooks/useMagicKey'
import logger from '@/logger/logger.browser'
import {
  useCurrentSimulation,
  useEngine,
  useFormState,
  useRule,
  useUser,
} from '@/publicodes-state'
import { useGotoNextQuestion } from '@/publicodes-state/hooks/useGotoNextQuestion/useGotoNextQuestion'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { ErrorWithCode } from '@nosgestesclimat/core/lib/errors'
import { cn } from 'cn'
import { useRouter } from 'next/navigation'
import type { MouseEvent } from 'react'
import { useCallback, useEffect, useState } from 'react'
import DontKnowButton from './question/DontKnowButton'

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
  question,
  onComplete = () => '',
  isEmbedded,
  remainingQuestions,
  isPending,
}: {
  question: DottedName
  onComplete?: () => void
  isEmbedded?: boolean
  remainingQuestions: DottedName[]
  isPending?: boolean
}) {
  const { t } = useClientTranslation()

  const router = useRouter()

  const { isIframe } = useIframe()

  const [persistedRemainingQuestions] = useState(remainingQuestions)

  const {
    gotoPrevQuestion,
    noPrevQuestion,
    noNextQuestion,
    currentQuestion,
    setCurrentQuestion,
    forgottenQuestions,
  } = useFormState()

  const { goToNextQuestion, isIntercalaireNext } = useGotoNextQuestion()

  // Determines if the current question is the last one of the test
  const isLastQuestion = isEmbedded
    ? (remainingQuestions.length === 1 &&
        remainingQuestions[0] === currentQuestion) ||
      remainingQuestions.length === 0
    : noNextQuestion

  const hasForgottenQuestionsOnLastQuestion =
    isLastQuestion && forgottenQuestions.length > 0

  const { situation } = useCurrentSimulation()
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

  const {
    isMissing,
    isFolded,
    value,
    activeNotifications,
    questionsOfMosaicFromParent,
  } = useRule(question)

  const { getValue } = useEngine()

  const canNavigateFromAnsweredForgottenQuestion =
    forgottenQuestions.includes(question) && !isMissing

  // Reset notifications when navigating away
  const hasActiveNotifications = activeNotifications.length > 0
  const { setValue: setNotificationValue } = useRule(
    hasActiveNotifications
      ? activeNotifications[activeNotifications.length - 1]
      : question
  )
  const resetNotification = useCallback(() => {
    if (hasActiveNotifications) {
      setNotificationValue(false, {})
    }
  }, [hasActiveNotifications, setNotificationValue])

  const { updateCurrentSimulation } = useUser()

  // Check if the numeric value or one of numeric mosaic children is out of bounds (floor/ceiling)
  const { isNextDisabled } = useIsDisabledByBounds(question)

  // Disable "Précédent" only when there's truly no previous question
  const hasNoPreviousQuestion = isEmbedded
    ? persistedRemainingQuestions.indexOf(question) === 0
    : noPrevQuestion

  const [startTime, setStartTime] = useState(() => Date.now())

  useEffect(() => {
    setStartTime(Date.now())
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

  const handleAnswerQuestion = useCallback(() => {
    if (questionsOfMosaicFromParent.length > 0) {
      questionsOfMosaicFromParent.forEach((mosaicQuestion) => {
        updateCurrentSimulation({
          foldedStepToAdd: {
            foldedStep: mosaicQuestion,
            value: getValue(mosaicQuestion),
            isMosaicChild: true,
          },
        })
      })
    }

    updateCurrentSimulation({
      foldedStepToAdd: {
        foldedStep: question,
        value,
        isMosaicParent: questionsOfMosaicFromParent.length > 0,
      },
    })
  }, [
    getValue,
    question,
    questionsOfMosaicFromParent,
    updateCurrentSimulation,
    value,
  ])

  const trackNextNavigation = useCallback(
    (timeSpentOnQuestion: number) => {
      trackEvent(
        captureClickFormNav({
          actionType: 'suivant',
          question,
          answer: value,
          timeSpentOnQuestion,
        })
      )
    },
    [question, value]
  )

  const trackPrevNavigation = useCallback(
    (timeSpentOnQuestion: number) => {
      trackEvent(
        captureClickFormNav({
          actionType: 'précédent',
          question,
          answer: value,
          timeSpentOnQuestion,
        })
      )
    },
    [question, value]
  )

  const navigateToNextEmbeddedQuestion = useCallback(() => {
    const nextIndex = (persistedRemainingQuestions.indexOf(question) || 0) + 1
    setCurrentQuestion(persistedRemainingQuestions[nextIndex] ?? null)
  }, [question, setCurrentQuestion, persistedRemainingQuestions])

  const navigateToPrevEmbeddedQuestion = useCallback(() => {
    const prevIndex = (persistedRemainingQuestions.indexOf(question) || 0) - 1
    setCurrentQuestion(persistedRemainingQuestions[prevIndex] ?? null)
  }, [question, setCurrentQuestion, persistedRemainingQuestions])

  const handleGoToNextQuestion = useCallback(
    (e: KeyboardEvent | MouseEvent) => {
      e.preventDefault()

      const timeSpentOnQuestion = Date.now() - startTime

      trackNextNavigation(timeSpentOnQuestion)

      if (isMissing) {
        handleAnswerQuestion()
      }

      handleMoveFocus()

      resetNotification()

      if (isEmbedded && persistedRemainingQuestions.length > 0) {
        navigateToNextEmbeddedQuestion()
      } else {
        goToNextQuestion()
      }

      if (isLastQuestion && !isIntercalaireNext) {
        onComplete()
      }
    },
    [
      startTime,
      trackNextNavigation,
      isMissing,
      handleAnswerQuestion,
      resetNotification,
      isEmbedded,
      goToNextQuestion,
      navigateToNextEmbeddedQuestion,
      isLastQuestion,
      isIntercalaireNext,
      onComplete,
      persistedRemainingQuestions.length,
    ]
  )

  const handleGoToPrevQuestion = useCallback(
    (e: KeyboardEvent | MouseEvent) => {
      e.preventDefault()

      if (hasNoPreviousQuestion) {
        router.back()
        return
      }

      trackPrevNavigation(Date.now() - startTime)

      if (isEmbedded) {
        navigateToPrevEmbeddedQuestion()
      } else {
        gotoPrevQuestion()
      }

      resetNotification()

      handleMoveFocus()
    },
    [
      hasNoPreviousQuestion,
      startTime,
      trackPrevNavigation,
      isEmbedded,
      gotoPrevQuestion,
      navigateToPrevEmbeddedQuestion,
      resetNotification,
      router,
    ]
  )

  useMagicKey({
    gotToNextQuestion: handleGoToNextQuestion,
    isLastQuestion,
  })

  const submitButtonKind = getSubmitButtonKind({
    isPending,
    isLastQuestion: isLastQuestion && !isIntercalaireNext,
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

  const submitButtonIsDisabled =
    isPending === true ||
    isNextDisabled ||
    (!isFolded && !canNavigateFromAnsweredForgottenQuestion)

  const submitButtonColor = 'primary'

  return (
    <div
      className={cn(
        'border-primary-100 sticky right-0 bottom-4 left-0 z-50 rounded-lg border-2 bg-white p-2 md:p-6',
        isEmbedded && 'static bg-transparent p-0',
        isIframe &&
          'relative right-auto bottom-auto left-auto z-0 bg-transparent',
        !submitButtonIsDisabled &&
          'scale-105 shadow-lg transition-all duration-500'
      )}>
      <div
        className={cn(
          'relative mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-2 md:gap-4',
          isEmbedded && 'justify-start'
        )}>
        <Button
          size="md"
          onClick={handleGoToPrevQuestion}
          disabled={isPending}
          variant="outlined"
          className="flex-1 px-3"
          title={t(
            'common.navigation.previousButton.label',
            'Aller à la question précédente'
          )}>
          <span aria-hidden className="hidden md:inline">
            ←
          </span>
           {t('Précédent')}
        </Button>

        <DontKnowButton
          className="-order-1 basis-full pt-2 sm:order-0 sm:flex-auto"
          question={question}
        />

        <Button
          color={submitButtonColor}
          disabled={submitButtonIsDisabled}
          size="md"
          title={submitButtonTitle}
          onClick={handleGoToNextQuestion}
          className={cn(
            'flex-1 p-3 text-sm',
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
