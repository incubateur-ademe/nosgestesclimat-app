import Emoji from '@/design-system/utils/Emoji'
import type { DottedName, FunFacts } from '@incubateur-ademe/nosgestesclimat'

export const defaultFunFactsRules: {
  [k in keyof Partial<FunFacts>]: DottedName
} = {
  percentageOfBicycleUsers: 'ui . organisations . transport . roule en vélo',
  percentageOfVegetarians: 'ui . organisations . alimentation . est végétarien',
  percentageOfCarOwners: 'ui . organisations . transport . roule en voiture',
}

export default function FunFactCard(props: {
  icons?: string
  title?: string
  value: number
}) {
  return (
    <li className="border-primary-100 flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
      <Emoji className="bg-primary-50 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg">
        {props.icons}
      </Emoji>
      <span className="text-sm text-gray-700 md:text-base">
        <strong className="text-default text-lg">
          {Math.round(props.value)} %
        </strong>{' '}
        {props.title}
      </span>
    </li>
  )
}
