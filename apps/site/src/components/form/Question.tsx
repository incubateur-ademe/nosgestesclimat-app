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
import { useAnswer, useFormFlow, useQuestion } from '@/publicodes-state'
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
  question,
  showInputsLabel,
  headingLevel,
  className,
  beforeInputsHelpText,
  inputOverride,
  hideDescription,
}: Props) {
  const {
    category,
    label,
    description,
    suggestions,
    unit,
    isMissing,
    value,
    choices,
    noneOption,
    activeNotifications,
  } = useQuestion(question)
  const { answer, outOfBoundsQuestions } = useAnswer(question)

  const { questionsByCategories } = useFormFlow()

  const currentCategoryQuestions = category
    ? questionsByCategories[category]
    : []

  const refCurrentCategoryQuestions = useRef(currentCategoryQuestions)

  // Set dynamically the page title
  useUpdatePageTitle({
    category: category ?? '',
    countCategoryQuestions: currentCategoryQuestions.length,
    currentQuestionIndex:
      refCurrentCategoryQuestions.current.indexOf(question) + 1,
  })

  const [isOpen, setIsOpen] = useState(showInputsLabel ? false : true)
  const locale = useLocale()

  const warningId = getWarningId(question)
  const describedBy = `${QUESTION_DESCRIPTION_BUTTON_ID}-content ${warningId} notification-message`

  return (
    <>
      <div className={cn('mb-6 flex flex-col items-start', className)}>
        <Label
          question={question}
          label={label}
          description={hideDescription ? undefined : description}
          headingLevel={headingLevel}
          id="question-label"
        />

        <Suggestions question={question} suggestions={suggestions} />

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
              {answer?.kind === 'number' && (
                <NumberInput
                  unit={unit}
                  value={answer.value}
                  onChange={(values) => answer.onChange(values.floatValue)}
                  placeholder={
                    isMissing && typeof value === 'number'
                      ? value.toLocaleString(locale, {
                          maximumFractionDigits: value < 10 ? 1 : 0,
                        })
                      : ''
                  }
                  data-testid={question}
                  id={DEFAULT_FOCUS_ELEMENT_ID}
                  aria-describedby={describedBy}
                  aria-labelledby="question-label"
                />
              )}

              {answer?.kind === 'boolean' && (
                <BooleanInput
                  value={answer.value}
                  onChange={answer.onChange}
                  data-testid={question}
                  label={label ?? ''}
                  firstInputId={DEFAULT_FOCUS_ELEMENT_ID}
                  aria-describedby={describedBy}
                  aria-labelledby="question-label"
                />
              )}

              {answer?.kind === 'choices' && (
                <ChoicesInput
                  question={question}
                  choices={choices}
                  value={answer.value}
                  onChange={answer.onChange}
                  data-testid={question}
                  label={label ?? ''}
                  firstInputId={DEFAULT_FOCUS_ELEMENT_ID}
                  aria-describedby={describedBy}
                  aria-labelledby="question-label"
                />
              )}

              {(answer?.kind === 'selectMosaic' ||
                answer?.kind === 'numberMosaic') && (
                <Mosaic
                  question={question}
                  firstInputId={DEFAULT_FOCUS_ELEMENT_ID}
                  mosaic={answer}
                  label={label}
                  noneOption={noneOption}
                  outOfBoundsQuestions={outOfBoundsQuestions}
                />
              )}
            </>
          ))}
      </div>

      {/* AnimatePresence stays mounted so exit animations play when a warning is removed */}
      <AnimatePresence>
        {outOfBoundsQuestions.map((outOfBoundsQuestion) => (
          <Warning
            key={outOfBoundsQuestion}
            question={outOfBoundsQuestion}
            id={getWarningId(outOfBoundsQuestion)}
          />
        ))}
      </AnimatePresence>

      {activeNotifications.length > 0 && (
        <Notification
          notification={activeNotifications[activeNotifications.length - 1]}
        />
      )}
      <DontKnowButton
        question={question}
        isMissing={isMissing}
        value={value}
      />
    </>
  )
}
