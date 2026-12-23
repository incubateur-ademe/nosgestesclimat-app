'use client'

import Trans from '@/components/translation/trans/TransClient'
import { XIcon } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { ACTION_DRAWER_SEARCH_PARAM } from './constants'

interface Props {
  title: string
  footer?: React.ReactNode
  children: React.ReactNode
}

/**
 * Side panel on desktop, bottom sheet on mobile.
 */
export default function ActionDrawer({ title, footer, children }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  // Closed right away, without waiting for the page to render without it
  const [isOpen, setIsOpen] = useState(true)

  const handleOpenChange = (open: boolean) => {
    if (open) return

    setIsOpen(false)

    const searchParams = new URLSearchParams(window.location.search)
    searchParams.delete(ACTION_DRAWER_SEARCH_PARAM)
    const search = searchParams.toString()
    router.replace(search ? `${pathname}?${search}` : pathname, {
      scroll: false,
    })
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-1000 bg-black/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className="animate-drawer-in-bottom md:animate-drawer-in-right fixed inset-x-0 bottom-0 z-1001 flex max-h-[90dvh] flex-col rounded-t-2xl bg-white shadow-xl outline-none motion-reduce:animate-none md:inset-y-0 md:left-auto md:max-h-none md:w-200 md:max-w-[90vw] md:rounded-l-2xl md:rounded-tr-none">
          <div className="flex justify-end border-b border-slate-200 p-2">
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            <Dialog.Close className="focus-visible:ring-primary-700 flex size-10 items-center justify-center rounded-full hover:bg-slate-100 focus-visible:ring-2 focus-visible:outline-none">
              <XIcon aria-hidden="true" />
              <span className="sr-only">
                <Trans i18nKey="common.close">Fermer</Trans>
              </span>
            </Dialog.Close>
          </div>

          <div className="grow overflow-y-auto p-4 md:p-8">{children}</div>

          {footer ? (
            <div className="flex justify-center border-t border-slate-200 p-4">
              {footer}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
