import ChoiceInput from '@/components/misc/ChoiceInput'
import Emoji from '@/design-system/utils/Emoji'
import { useRule } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { cn } from 'cn'

interface Props {
  question: DottedName
  choice: string
  active: boolean
  setValue: (value: string) => void
  id?: string
  isWithinGrid?: boolean
}

export default function Choice({
  question,
  choice,
  active,
  setValue,
  id,
  isWithinGrid,
  ...props
}: Props) {
  const { title, description, icons } = useRule(
    `${question} . ${choice}` as DottedName
  )

  return (
    <ChoiceInput
      label={
        <>
          <span className="inline-flex">{title}</span>
          {icons ? (
            <>
              {' '}
              <Emoji
                className={cn(
                  'inline-flex items-center',
                  isWithinGrid && 'hidden items-center md:inline-flex'
                )}>
                {icons}
              </Emoji>
            </>
          ) : null}
        </>
      }
      labelText={title ?? ''}
      description={description}
      active={active}
      onClick={() => setValue(choice)}
      id={id}
      isWithinGrid={isWithinGrid}
      {...props}
    />
  )
}
