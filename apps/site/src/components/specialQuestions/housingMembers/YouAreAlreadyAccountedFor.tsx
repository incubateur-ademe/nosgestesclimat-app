import Trans from '@/components/translation/trans/TransClient'
import { cn } from 'cn'
import { Check, UserRound } from 'lucide-react'

interface Props {
  className?: string
}

export default function YouAreAlreadyAccountedFor({ className }: Props) {
  return (
    <div
      className={cn(
        'border-primary-700 bg-primary-50 flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4',
        className
      )}>
      <div className="flex items-center gap-3">
        <UserRound
          aria-hidden="true"
          className="text-primary-700 size-6 shrink-0"
        />
        <span className="font-medium">
          <Trans i18nKey="housingMembers.youAreAlreadyAccountedFor.label">
            Vous êtes déjà compté
          </Trans>
        </span>
      </div>
      <span className="border-primary-300 text-primary-700 flex shrink-0 items-center gap-1 rounded-full border bg-white px-3 py-1 text-sm font-medium">
        <Check aria-hidden="true" className="size-4" />
        <Trans i18nKey="housingMembers.youAreAlreadyAccountedFor.value">
          1 personne
        </Trans>
      </span>
    </div>
  )
}
