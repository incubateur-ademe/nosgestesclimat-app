'use client'

import CloseIcon from '@/components/icons/Close'
import ContentLarge from '@/components/layout/ContentLarge'
import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useDebug } from '@/hooks/useDebug'
import { useFormFlow } from '@/providers/form/FormFlowProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { cn } from 'cn'
import Question from './summary/Question'

interface Props {
  toggleQuestionList: () => void
  isQuestionListOpen: boolean
}
export default function Summary({
  toggleQuestionList,
  isQuestionListOpen,
}: Props) {
  const isDebug = useDebug()
  const { t } = useClientTranslation()

  const { relevantQuestions } = useFormFlow()

  return (
    <div
      className={cn(
        'my-8 px-4',
        isQuestionListOpen || isDebug ? 'block' : 'hidden'
      )}>
      <ContentLarge>
        <div className="flex items-start justify-between">
          <h2 className="mb-4 text-lg md:text-xl">
            <Trans>Toutes les questions</Trans>
          </h2>

          <Button
            size="xs"
            className="gap-2"
            variant="text"
            aria-label={t('Ferme')}
            onClick={() => toggleQuestionList()}>
            <CloseIcon className="fill-primary-700 w-5" />{' '}
            <span className="sr-only sm:hidden">
              <Trans>Fermer</Trans>
            </span>
            <span className="hidden text-sm sm:inline">
              <Trans>Fermer</Trans>
            </span>
          </Button>
        </div>
        {relevantQuestions.map((question: DottedName, index: number) => (
          <Question
            key={question}
            question={question}
            toggleQuestionList={toggleQuestionList}
            index={index}
          />
        ))}
      </ContentLarge>
    </div>
  )
}
