'use client'

import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from 'cn'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'

import AirplaneTravel from './AirplaneTravel'
import { AirplaneTravelFocusProvider } from './airplaneTravelList/contexts/AirplaneTravelFocusContext'
import { useAirplaneTravelList } from './airplaneTravelList/hooks/useAirplaneTravelList'
import type { AirplaneTravelListProps } from './airplaneTravelList/types'

const TOAST_DISPLAY_DURATION = 5_000

export default function AirplaneTravelList(props: AirplaneTravelListProps) {
  return (
    <AirplaneTravelFocusProvider>
      <AirplaneTravelListContent {...props} />
    </AirplaneTravelFocusProvider>
  )
}

function AirplaneTravelListContent({
  travels: controlledTravels,
  onChange,
  className,
}: AirplaneTravelListProps) {
  const { t } = useClientTranslation()
  const {
    travels,
    modes,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    removeTravel,
  } = useAirplaneTravelList({ travels: controlledTravels, onChange })

  const handleRemove = (id: string) => {
    removeTravel(id)
    toast.success(t('airplaneTravel.removeSuccess', 'Voyage supprimé'), {
      duration: TOAST_DISPLAY_DURATION,
    })
  }

  return (
    <div className={cn('flex w-full flex-col gap-8', className)}>
      <ul className="flex w-full list-none flex-col gap-6 p-0">
        {travels.map((travel, index) => (
          <li key={travel.id}>
            <AirplaneTravel
              travel={travel}
              mode={modes[travel.id] ?? 'edit'}
              title={t('airplaneTravelList.title', 'Voyage {{number}}', {
                number: index + 1,
              })}
              onChange={changeTravel}
              onModeChange={(mode) => changeMode(travel.id, mode)}
              onRemove={travels.length > 1 ? handleRemove : undefined}
            />
          </li>
        ))}
      </ul>

      <Button
        type="button"
        variant="outlined"
        size="md"
        className="gap-2 self-start"
        disabled={!canAddTravel}
        onClick={addTravel}>
        <Plus aria-hidden="true" className="size-5" />
        {t('airplaneTravelList.add', 'Ajouter un voyage')}
      </Button>
    </div>
  )
}
