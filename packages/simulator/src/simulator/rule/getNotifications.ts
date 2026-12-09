import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getNamespace } from '../../model/getNamespace.ts'
import type { SafeEvaluate } from '../../types.ts'

interface Props {
  dottedName: DottedName
  everyNotifications: DottedName[]
  safeEvaluate: SafeEvaluate
}

export function getNotifications({
  dottedName,
  everyNotifications,
  safeEvaluate,
}: Props) {
  const notifications = everyNotifications.filter((notification) => {
    const splitNotification = notification.split(' . ')
    // If notification dottedName has only two names (itself and its category), it should apply to the whole category.
    if (splitNotification.length <= 2) {
      return splitNotification[0] === getNamespace(dottedName)
    }
    // If not, it should apply to the subcategory
    return splitNotification[1] === dottedName.split(' . ')[1]
  })

  const activeNotifications = notifications.filter(
    (notification) => safeEvaluate(notification)?.nodeValue
  )

  return { activeNotifications }
}
