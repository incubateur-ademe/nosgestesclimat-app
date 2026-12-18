import {
  getBackgroundDarkColor,
  getBackgroundLightColor,
} from '@/helpers/getCategoryColorClass'
import { useIsClient } from '@/hooks/useIsClient'
import { useOptionalFormFlow } from '@/providers/form/FormFlowProvider'
import { cn } from 'cn'

export default function Progress() {
  const flow = useOptionalFormFlow()
  const currentCategory = flow?.currentCategory ?? null
  const progression = flow?.progression ?? 0

  const percentage = Math.round(progression * 100)

  // Both the advancement and the category come from the engine, which only
  // exists on the client: rendered on the server the bar would keep its default
  // colour (and a stale value), and React would regenerate the tree after
  // hydrating a question URL opened directly.
  const isClient = useIsClient()

  if (!isClient || currentCategory === 'profil') {
    return null
  }

  return (
    <div
      role="progressbar"
      aria-label="Progression de la simulation"
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${percentage}% complété`}
      className="absolute right-0 bottom-0 left-0 h-1">
      {/* Barre de fond */}
      <div
        className={cn(
          'absolute right-0 bottom-0 left-0 h-1 transition-transform',
          getBackgroundLightColor(currentCategory)
        )}
        aria-hidden="true"
      />
      {/* Barre de progression */}
      <div
        className={cn(
          'absolute right-0 bottom-0 left-0 h-1 origin-left transition-transform',
          getBackgroundDarkColor(currentCategory)
        )}
        style={{ transform: `scaleX(${progression})` }}
        aria-hidden="true"
      />
    </div>
  )
}
