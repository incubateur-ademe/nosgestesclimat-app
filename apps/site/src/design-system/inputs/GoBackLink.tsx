'use client'

import Link from '@/components/Link'
import Trans from '@/components/translation/trans/TransClient'
import { useRouter } from 'next/navigation'

interface Props {
  href: string
  className?: string
  /** Go back to the previous page when there is one, to `href` otherwise */
  backInHistory?: boolean
}

export default function GoBackLink({ className, href, backInHistory }: Props) {
  const router = useRouter()

  return (
    <Link
      href={href}
      onClick={(event) => {
        if (backInHistory && window.history.length > 1) {
          event.preventDefault()
          router.back()
        }
      }}
      className={`${className} text-primary-700 inline-block px-0 text-[1rem]! font-bold no-underline transition-opacity hover:opacity-80`}>
      ← <Trans>Retour</Trans>
    </Link>
  )
}
