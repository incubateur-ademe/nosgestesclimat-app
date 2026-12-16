'use client'

import BlockSkeleton from '@/design-system/layout/BlockSkeleton'
import Link from '@/design-system/links/Link'
import { useIsClient } from '@/hooks/useIsClient'
import { useOptionalFormFlow } from '@/providers/form/FormFlowProvider'
import { cn } from 'cn'
import Logo from '../misc/Logo'
import TotalFootprintNumber from '../misc/TotalFootprintNumber'
import Category from './topBar/Category'
import Progress from './topBar/Progress'
import TotalButtons from './topBar/TotalButtons'

export default function TopBar({
  toggleQuestionList,
  simulationMode = true,
  showTotal = false,
  className,
}: {
  toggleQuestionList?: () => void
  simulationMode?: boolean
  showTotal?: boolean
  className?: string
}) {
  const flow = useOptionalFormFlow()
  const currentCategory = flow?.currentCategory ?? null

  // The category comes from the engine, which only exists on the client: without
  // this the server would render the skeleton and the first client render the
  // category, and React would regenerate the tree during hydration.
  const isClient = useIsClient()

  return (
    <header
      className={cn(
        'sticky top-0 z-50 h-16 w-full bg-white',
        !simulationMode && 'static z-0 bg-white',
        className
      )}>
      <div
        className={cn(
          'relative flex h-full items-center gap-4 overflow-visible pt-2 pb-3 lg:pt-4 lg:pb-5',
          !simulationMode && 'border-primary-100 border-b'
        )}>
        {simulationMode && <Progress />}

        <div className="mb-0 flex w-full max-w-5xl justify-between overflow-visible pr-4 pl-1 lg:mx-auto lg:px-4">
          <div className="flex items-center gap-1 md:gap-4">
            {!showTotal && (
              <>
                <Link href="/" className="mr-2 md:mr-0">
                  <Logo size="sm" />
                </Link>
                <span aria-hidden className="my-auto h-8 w-px bg-slate-300" />
              </>
            )}

            <div className="flex max-h-12">
              {showTotal ? (
                <TotalFootprintNumber
                  size="lg"
                  className="flex-row items-baseline bg-white md:gap-1"
                />
              ) : isClient && currentCategory ? (
                <Category category={currentCategory} />
              ) : (
                <BlockSkeleton />
              )}
            </div>
          </div>
          {toggleQuestionList ? (
            <TotalButtons toggleQuestionList={toggleQuestionList} />
          ) : null}
        </div>
      </div>
    </header>
  )
}
