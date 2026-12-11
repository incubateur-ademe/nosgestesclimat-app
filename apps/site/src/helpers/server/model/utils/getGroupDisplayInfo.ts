import type { SimulationResultGroupInfo } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

export interface GroupDisplayInfo {
  type: SimulationResultGroupInfo['type']
  name: string
  href: string
}

export function getGroupDisplayInfo(
  group: SimulationResultGroupInfo
): GroupDisplayInfo {
  if (group.type === 'group') {
    return {
      type: group.type,
      name: group.value.name,
      href: `/amis/resultats?groupId=${group.value.id}`,
    }
  }

  return {
    type: group.type,
    name: group.value.name,
    href: `/organisations/${group.value.organisation.slug}/campagnes/${group.value.slug}`,
  }
}
