import { cn } from 'cn'
import { Slider } from '../shadcn/slider'

const DEFAULT_STEP = 1

interface Props {
  id: string
  instructionLabel: string
  value: number | null
  onValueChange: (value: number) => void
  onValueCommit: (value: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  hint?: string
  minLabel?: string
  maxLabel?: string
}

export default function SliderNumberInput({
  id,
  instructionLabel,
  value,
  onValueChange,
  onValueCommit,
  min,
  max,
  step = DEFAULT_STEP,
  unit,
  hint,
  minLabel,
  maxLabel,
}: Props) {
  const displayedValue = value ?? 0

  return (
    <div className="w-xl max-w-full">
      <p id={`${id}-instruction`} className="mb-0 text-base font-medium">
        {instructionLabel}
      </p>

      <div
        className={cn(
          'mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1',
          displayedValue > 100 && 'gap-x-2'
        )}>
        <p
          className={cn(
            'm-0 min-w-20 text-4xl font-bold md:text-5xl',
            displayedValue > 100 && 'min-w-28'
          )}>
          {displayedValue}
          {unit ? (
            <span className="ml-1 align-super text-lg font-semibold">
              {unit}
            </span>
          ) : null}
        </p>

        {hint ? (
          <span className="bg-primary-100 text-primary-700 rounded-md px-2 py-1 text-sm font-medium">
            {hint}
          </span>
        ) : null}
      </div>

      <Slider
        value={[value ?? min]}
        min={min}
        max={max}
        step={step}
        onValueChange={([nextValue]) => onValueChange(nextValue)}
        onValueCommit={([nextValue]) => onValueCommit(nextValue)}
        thumbProps={{
          'aria-labelledby': 'question-label',
          'aria-describedby': `${id}-instruction`,
          'aria-valuetext': formatValueText({
            value: displayedValue,
            unit,
            hint,
          }),
          'data-testid': id,
        }}
      />

      <div className="text-primary-700 mt-2 flex justify-between text-sm md:text-base">
        <span>{formatBoundLabel({ label: minLabel, bound: min, unit })}</span>
        <span>{formatBoundLabel({ label: maxLabel, bound: max, unit })}</span>
      </div>
    </div>
  )
}

function formatBoundLabel({
  label,
  bound,
  unit,
}: {
  label?: string
  bound: number
  unit?: string
}): string {
  if (label) return label
  return unit ? `${bound} ${unit}` : String(bound)
}

function formatValueText({
  value,
  unit,
  hint,
}: {
  value: number
  unit?: string
  hint?: string
}): string {
  return [unit ? `${value} ${unit}` : String(value), hint]
    .filter(Boolean)
    .join(', ')
}
