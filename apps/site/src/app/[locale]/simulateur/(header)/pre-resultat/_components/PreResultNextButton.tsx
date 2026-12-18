'use client'

import Trans from '@/components/translation/trans/TransClient'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import { getSimulationComputationStatus } from '@/services/simulations/get-simulation-computation-status'
import {
  isSimulationComputationInProgress,
  type SimulationComputationStatus,
} from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import { useEffect, useState } from 'react'

// Cap polling at 5s so a slow or stalled worker never blocks navigation.
const COMPUTATION_POLL_DELAYS_MS = [
  1000, 500, 500, 500, 500, 1000, 1000,
] as const

interface Props {
  simulationId: string
  initialStatus: SimulationComputationStatus | null
  nextHref: string
}

export default function PreResultNextButton({
  simulationId,
  initialStatus,
  nextHref,
}: Props) {
  const [isComputing, setIsComputing] = useState(() =>
    isSimulationComputationInProgress(initialStatus)
  )

  useEffect(() => {
    if (!isSimulationComputationInProgress(initialStatus)) return

    const controller = new AbortController()
    const isAborted = () => controller.signal.aborted
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timeoutId = setTimeout(resolve, ms)
      })

    const poll = async () => {
      for (const delayMs of COMPUTATION_POLL_DELAYS_MS) {
        await sleep(delayMs)
        if (isAborted()) return

        try {
          const status = await getSimulationComputationStatus(simulationId)
          if (isAborted()) return
          if (!isSimulationComputationInProgress(status)) {
            setIsComputing(false)
            return
          }
        } catch {
          if (isAborted()) return
        }
      }
      if (!isAborted()) {
        setIsComputing(false)
      }
    }

    void poll()

    return () => {
      controller.abort()
      if (timeoutId !== undefined) clearTimeout(timeoutId)
    }
  }, [simulationId, initialStatus])

  return (
    <ButtonLink
      href={nextHref}
      loading={isComputing}
      prefetch={!isComputing}
      showLoadingOnClick
      data-testid="pre-result-next-button">
      <Trans i18nKey="simulator.preResult.nextButton">Suivant</Trans>
    </ButtonLink>
  )
}
