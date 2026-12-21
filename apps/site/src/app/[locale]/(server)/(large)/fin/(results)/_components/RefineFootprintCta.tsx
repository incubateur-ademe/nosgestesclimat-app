'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import Card from '@/design-system/layout/Card'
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
    <Card className="border-primary-200 mb-8 flex-col items-start justify-between gap-4 rounded-2xl px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="bg-primary-100 flex size-11 shrink-0 items-center justify-center rounded-full">
          <svg className="size-7" viewBox="0 0 28 28" fill="none">
            <circle
              cx="14"
              cy="14"
              r="12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 2.5"
              className="text-primary-400"
            />
            <circle
              cx="14"
              cy="14"
              r="7.5"
              stroke="currentColor"
              strokeWidth="1.75"
              className="text-primary-700"
            />
            <circle
              cx="14"
              cy="14"
              r="3.5"
              fill="currentColor"
              className="text-secondary-700"
            />
          </svg>
        </span>

        <div>
          <p className="text-default mb-0.5 text-base leading-snug">
            {isResuming ? (
              <Trans i18nKey="endpage.refineFootprint.resumeDescription">
                <strong className="text-primary-700 font-bold">
                  Reprenez les questions complémentaires
                </strong>{' '}
                pour avoir un résultat encore plus précis (boissons, vacances,
                déchets…).
              </Trans>
            ) : (
              <Trans i18nKey="endpage.refineFootprint.description">
                <strong className="text-primary-700 font-bold">
                  Répondez à des questions complémentaires
                </strong>{' '}
                pour avoir un résultat encore plus précis (boissons, vacances,
                déchets…).
              </Trans>
            )}
          </p>
          <p className="mb-0 text-sm text-slate-500">
            <Trans i18nKey="endpage.refineFootprint.duration">
              Environ 5 minutes
            </Trans>
          </p>
        </div>
      </div>

      <Button
        variant="outlined"
        loading={isPending}
        disabled={isPending}
        className="w-full shrink-0 sm:w-auto"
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
            Préciser votre empreinte
          </Trans>
        )}
      </Button>
    </Card>
  )
}
