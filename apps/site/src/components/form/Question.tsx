'use client'

import BooleanInput from '@/components/form/question/BooleanInput'
import ChoicesInput from '@/components/form/question/ChoicesInput'
import Label from '@/components/form/question/Label'
import Mosaic from '@/components/form/question/Mosaic'
import Notification from '@/components/form/question/Notification'
import NumberInput from '@/components/form/question/NumberInput'
import Suggestions from '@/components/form/question/Suggestions'
import {
  DEFAULT_FOCUS_ELEMENT_ID,
  QUESTION_DESCRIPTION_BUTTON_ID,
} from '@/constants/accessibility'
import Button from '@/design-system/buttons/Button'
import { getWarningId } from '@/helpers/question/getWarningId'
import { useUpdatePageTitle } from '@/hooks/simulation/useUpdatePageTitle'
import { useLocale } from '@/hooks/useLocale'
import { useFormFlow, useQuestionWrite } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { cn } from 'cn'
import { AnimatePresence } from 'framer-motion'
import { useRef, useState } from 'react'
import Trans from '../translation/trans/TransClient'
import DontKnowButton from './question/DontKnowButton'
import Warning from './question/Warning'

interface Props {
  question: DottedName
  showInputsLabel?: React.ReactNode | string
  headingLevel?: 1 | 2 | 3
  className?: string
  beforeInputsHelpText?: React.ReactNode | string | null
  inputOverride?: React.ReactNode
  hideDescription?: boolean
}

export default function Question({
  question: dottedName,
  showInputsLabel,
  headingLevel,
  className,
  beforeInputsHelpText,
  inputOverride,
  hideDescription,
}: Props) {
  const question = useQuestionWrite(dottedName)

  const { questionsByCategories } = useFormFlow()

  const currentCategoryQuestions = question.category
    ? questionsByCategories[question.category]
    : []

  const refCurrentCategoryQuestions = useRef(currentCategoryQuestions)

  // Set dynamically the page title
  useUpdatePageTitle({
    category: question.category ?? '',
    countCategoryQuestions: currentCategoryQuestions.length,
    currentQuestionIndex:
      refCurrentCategoryQuestions.current.indexOf(dottedName) + 1,
  })

  const [isOpen, setIsOpen] = useState(showInputsLabel ? false : true)
  const locale = useLocale()

  const warningId = getWarningId(dottedName)
  const describedBy = `${QUESTION_DESCRIPTION_BUTTON_ID}-content ${warningId} notification-message`

  return (
    <>
      <div className={cn('mb-6 flex flex-col items-start', className)}>
        <Label
          question={dottedName}
          label={question.label}
          description={hideDescription ? undefined : question.description}
          headingLevel={headingLevel}
          id="question-label"
        />

        <Suggestions
          question={dottedName}
          suggestions={question.suggestions}
        />

        {showInputsLabel ? (
          <Button
            variant="link"
            size="xs"
            onClick={() => setIsOpen((prevIsOpen) => !prevIsOpen)}
            className="mb-2">
            {isOpen ? <Trans>Fermer</Trans> : showInputsLabel}
          </Button>
        ) : null}

        {beforeInputsHelpText}
        {isOpen &&
          (inputOverride ?? (
            <>
              {question.answer?.kind === 'number' && (
                <NumberInput
                  unit={question.unit}
                  value={question.answer.value}
                  onChange={(values) =>
                    question.answer?.kind === 'number' &&
                    question.answer.onChange(values.floatValue)
                  }
                  placeholder={
                    question.isMissing && typeof question.value === 'number'
                      ? question.value.toLocaleString(locale, {
                          maximumFractionDigits: question.value < 10 ? 1 : 0,
                        })
                      : ''
                  }
                  data-testid={dottedName}
                  id={DEFAULT_FOCUS_ELEMENT_ID}
                  aria-describedby={describedBy}
                  aria-labelledby="question-label"
                />
              )}

              {question.answer?.kind === 'boolean' && (
                <BooleanInput
                  value={question.answer.value}
                  onChange={question.answer.onChange}
                  data-testid={dottedName}
                  label={question.label ?? ''}
                  firstInputId={DEFAULT_FOCUS_ELEMENT_ID}
                  aria-describedby={describedBy}
                  aria-labelledby="question-label"
                />
              )}

              {question.answer?.kind === 'choices' && (
                <ChoicesInput
                  question={dottedName}
                  choices={question.choices}
                  value={question.answer.value}
                  onChange={question.answer.onChange}
                  data-testid={dottedName}
                  label={question.label ?? ''}
                  firstInputId={DEFAULT_FOCUS_ELEMENT_ID}
                  aria-describedby={describedBy}
                  aria-labelledby="question-label"
                />
              )}

              {(question.answer?.kind === 'selectMosaic' ||
                question.answer?.kind === 'numberMosaic') && (
                <Mosaic
                  question={dottedName}
                  firstInputId={DEFAULT_FOCUS_ELEMENT_ID}
                  mosaic={question.answer}
                  label={question.label}
                  noneOption={question.noneOption}
                  outOfBoundsQuestions={question.outOfBoundsQuestions}
                />
              )}
            </>
          ))}
      </div>

      {/* AnimatePresence stays mounted so exit animations play when a warning is removed */}
      <AnimatePresence>
        {question.outOfBoundsQuestions.map((outOfBoundsQuestion) => (
          <Warning
            key={outOfBoundsQuestion}
            question={outOfBoundsQuestion}
            id={getWarningId(outOfBoundsQuestion)}
          />
        ))}
      </AnimatePresence>

      {question.activeNotifications.length > 0 && (
        <Notification
          notification={
            question.activeNotifications[
              question.activeNotifications.length - 1
            ]
          }
        />
      )}
      <DontKnowButton
        question={dottedName}
        isMissing={question.isMissing}
        value={question.value}
      />
    </>
  )
}
