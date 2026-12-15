'use client'

import TopBar from '@/components/simulation/TopBar'
import { useDebug } from '@/hooks/useDebug'
import { useIframe } from '@/hooks/useIframe'
import { useIsClient } from '@/hooks/useIsClient'
import { useOptionalFormFlow } from '@/providers/form/FormFlowProvider'
import { cn } from 'cn'
import { useCallback, useState } from 'react'
import Summary from './Summary'
import SimulateurSkeleton from './skeleton'

export default function SimulateurLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { isIframe } = useIframe()
  const flow = useOptionalFormFlow()
  const currentCategory = flow?.currentCategory ?? null

  // The engine — and therefore the current category — only exists on the client
  // (see `useSimulator`), so the skeleton must stay until the client has taken
  // over: on the first client render the category is already known, and the
  // skeleton rendered by the server would be swapped during hydration.
  const isClient = useIsClient()
  const isInitialized = isClient && !!currentCategory

  const [isQuestionListOpen, setIsQuestionListOpen] = useState(false)
  const toggleQuestionList = useCallback(() => {
    setIsQuestionListOpen((prevIsQuestionListOpen) => {
      return !prevIsQuestionListOpen
    })
  }, [])
  const isDebug = useDebug()

  return (
    <div
      className={cn(
        'flex min-h-screen flex-1 flex-col',
        isIframe && 'h-auto md:min-h-screen'
      )}>
      <TopBar toggleQuestionList={toggleQuestionList} />

      <div className="flex flex-1 flex-col pb-20 md:pt-8 lg:px-0">
        {isInitialized && isQuestionListOpen && isDebug && (
          <Summary
            toggleQuestionList={toggleQuestionList}
            isQuestionListOpen={isQuestionListOpen}
          />
        )}

        <div
          className={cn(
            'flex flex-1 flex-col md:pt-8',
            isQuestionListOpen && !isDebug ? 'hidden' : 'flex'
          )}>
          {isInitialized ? children : <SimulateurSkeleton />}
        </div>
      </div>
    </div>
  )
}
