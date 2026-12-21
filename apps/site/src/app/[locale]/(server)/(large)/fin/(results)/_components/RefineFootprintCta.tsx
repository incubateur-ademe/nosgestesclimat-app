'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import { startMinorQuestions } from '@/services/simulations/start-minor-questions'
import { useTransition } from 'react'

interface Props {
  simulationId: string
  isResuming: boolean
}

export default function RefineFootprintCta({
  simulationId,
  isResuming,
}: Props) {
  const [isPending, startTransition] = useTransition()

  return (
    <div className="mb-8 flex justify-center">
      <Button
        variant="outlined"
        loading={isPending}
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            await startMinorQuestions({ simulationId })
          })
        }}>
        {isResuming ? (
          <Trans i18nKey="endpage.refineFootprint.resumeCta">
            Reprendre l&apos;approfondissement
          </Trans>
        ) : (
          <Trans i18nKey="endpage.refineFootprint.cta">
            Préciser mon empreinte
          </Trans>
        )}
      </Button>
    </div>
  )
}
