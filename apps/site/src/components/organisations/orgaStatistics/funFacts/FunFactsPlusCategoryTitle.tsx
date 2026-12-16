import Title from '@/design-system/layout/Title'
import { useIsClient } from '@/hooks/useIsClient'
import { useRule } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export default function FunFactsPlusCategoryTitle({
  category,
}: {
  category: DottedName
}) {
  // The engine only exists on the client (see `useSimulator`): the title it
  // holds would be missing from the server's render, and React would regenerate
  // the tree. Waiting for the mount keeps both renders identical.
  const isClient = useIsClient()

  if (!isClient) {
    return null
  }

  return <FunFactsPlusCategoryTitleContent category={category} />
}

function FunFactsPlusCategoryTitleContent({
  category,
}: {
  category: DottedName
}) {
  const { title } = useRule(category)

  return <Title tag="h3">{title}</Title>
}
