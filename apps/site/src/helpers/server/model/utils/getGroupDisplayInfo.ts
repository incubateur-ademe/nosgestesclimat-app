import type { SimulationResultGroupInfo } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

interface FriendsGroupDisplayInfo {
  /** A friends group ("test collectif") */
  type: 'group'
  id: string
  name: string
  href: string
}

interface PollDisplayInfo {
  /** An organisation campaign */
  type: 'poll'
  id: string
  name: string
  slug: string
  href: string
  organisation: { name: string; slug: string }
}

export type GroupDisplayInfo = FriendsGroupDisplayInfo | PollDisplayInfo

export function getGroupDisplayInfo(
  group: SimulationResultGroupInfo
): GroupDisplayInfo {
  if (group.type === 'group') {
    return {
      type: 'group',
      id: group.value.id,
      name: group.value.name,
      href: `/amis/resultats?groupId=${group.value.id}`,
    }
  }

  return {
    type: 'poll',
    id: group.value.id,
    name: group.value.name,
    slug: group.value.slug,
    organisation: group.value.organisation,
    href: `/organisations/${group.value.organisation.slug}/campagnes/${group.value.slug}`,
  }
}
