'use client'

import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from 'cn'
import { Plus } from 'lucide-react'

import AirplaneTravel from './AirplaneTravel'
import { useAirplaneTravelList } from './airplaneTravelList/hooks/useAirplaneTravelList'
import type { AirplaneTravelListProps } from './airplaneTravelList/types'

export default function AirplaneTravelList({
  travels: controlledTravels,
  onChange,
  className,
}: AirplaneTravelListProps) {
  const { t } = useClientTranslation()
  const {
    travels,
    modes,
    focusTravelId,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    consumeFocus,
    removeTravel,
  } = useAirplaneTravelList({ travels: controlledTravels, onChange })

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
              onRemove={travels.length > 1 ? removeTravel : undefined}
              shouldFocus={focusTravelId === travel.id}
              onFocusConsumed={() => consumeFocus(travel.id)}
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
