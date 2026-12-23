import { APP_ENV } from '@/env/app-env'
import { trackEvent } from '@/utils/analytics/trackEvent'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import posthog from 'posthog-js'

const TRACKING_KEY_SEPARATOR = '_'

export const getTrackingKey = (...keys: string[]): string => {
  return `ngc_tracking_${keys.join(TRACKING_KEY_SEPARATOR)}`
}

export const getIsEventTracked = (...keys: string[]): boolean => {
  const key = getTrackingKey(...keys)
  return safeLocalStorage.getItem(key) === 'true'
}

export const markAsEventTracked = (...keys: string[]): void => {
  const key = getTrackingKey(...keys)
  safeLocalStorage.setItem(key, 'true')
}

export type ActionEventSource = 'cross-sell'

/**
 * The page where the event happened.
 *
 * Page path is ambiguous with Next.js route interception and parallel routes.
 * Next.js uses the detail page path when detail page is displayed within a
 * dialog.
 *
 * Also used to deduplicate events so that events are triggered at least once per page.
 */
export type ActionEventFromPage =
  | 'result_page'
  | 'actions_catalogue_page'
  | 'action_details_page'
  | 'action_plan_page'

/**
 * How the action was displayed
 *
 * `modal` e.g. a dialog or a drawer
 * `page` a list item or a full page
 */
export type ActionDisplayMode = 'modal' | 'page'

/**
 * Where and how an action is displayed, for event attribution.
 *
 * Declared by page-level components and passed down as a single prop, so
 * shared components never hardcode page-specific values.
 */
export interface ActionTrackingContext {
  from: ActionEventFromPage
  displayMode: ActionDisplayMode
}

export const captureUniqueSessionActionEvent = ({
  actionTrackingId,
  actionThemeTrackingId,
  co2PotentialInKg,
  eventName,
  from,
  displayMode,
}: {
  actionTrackingId: string
  actionThemeTrackingId: string
  co2PotentialInKg?: number
  eventName:
    | 'action displayed'
    | 'action consulted'
    | 'action committed'
    | 'action abandonned'
  from: ActionEventFromPage
  displayMode: ActionDisplayMode
}) => {
  // We deduplicate all action events, only one is processed per session
  const sessionId =
    APP_ENV === 'development' ? 'dev_session_id' : posthog.get_session_id()

  // Event triggered maximum once per each item of the key
  const eventNameKey = [
    eventName.replace(' ', '_'),
    actionTrackingId,
    sessionId,
    from,
    displayMode,
  ].join(TRACKING_KEY_SEPARATOR)

  if (!getIsEventTracked(eventNameKey)) {
    trackEvent({
      eventName,
      properties: {
        action_name: actionTrackingId,
        action_theme: actionThemeTrackingId,
        co2_potential_kg: co2PotentialInKg,
        from,
        display_mode: displayMode,
      },
    })

    markAsEventTracked(eventNameKey)
  }
}
