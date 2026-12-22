'use client'

import { DEFAULT_FOCUS_ELEMENT_ID } from '@/constants/accessibility'
import { captureClickPlatsDiet } from '@/constants/tracking/trackers'
import Emoji from '@/design-system/utils/Emoji'
import useAnswerDraft from '@/hooks/simulation/useAnswerDraft'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useAnswerEditor } from '@/providers/form/FormFlowProvider'
import { useRule } from '@/providers/simulator/SimulatorProvider'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { cn } from 'cn'
import { useState } from 'react'
import {
  DISH_RULES,
  FREQUENCY_BUCKETS,
  FREQUENCY_ROWS,
  buildDishChildren,
  deriveStateFromChildren,
  type Diet,
  type FrequencyBucketId,
  type FrequencyRow,
  type FrequencySelection,
} from './platsFrequency'

interface Props {
  question: DottedName
}

export default function PlatsFrequencyInput({ question }: Props) {
  const { t } = useClientTranslation()
  const answerDraft = useAnswerDraft(question)
  const answerEditor = useAnswerEditor()

  const [{ diet, selection }, setState] = useState(() =>
    deriveStateFromChildren(
      answerDraft?.kind === 'numberMosaic'
        ? Object.fromEntries(
            answerDraft.children.map((child) => [child.dottedName, child.value])
          )
        : undefined
    )
  )

  const save = (nextDiet: Diet, nextSelection: FrequencySelection) => {
    setState({ diet: nextDiet, selection: nextSelection })
    answerEditor.edit(
      question,
      {
        kind: 'numberMosaic',
        none: false,
        // An empty children object withdraws the answer: the question goes back
        // to the model's defaults.
        children: buildDishChildren(nextDiet, nextSelection) ?? {},
      },
      0
    )
  }

  const rowLabels: Record<FrequencyRow, { title: string; examples: string }> = {
    viandeRouge: {
      title: t(
        'simulator.customQuestions.plats.frequency.viandeRouge',
        'Viande rouge'
      ),
      examples: t(
        'simulator.customQuestions.plats.frequency.viandeRouge.examples',
        'bœuf, veau, agneau, steak haché'
      ),
    },
    viandeBlanche: {
      title: t(
        'simulator.customQuestions.plats.frequency.viandeBlanche',
        'Viande blanche'
      ),
      examples: t(
        'simulator.customQuestions.plats.frequency.viandeBlanche.examples',
        'poulet, dinde, porc, jambon'
      ),
    },
    poissonGras: {
      title: t(
        'simulator.customQuestions.plats.frequency.poissonGras',
        'Poisson gras'
      ),
      examples: t(
        'simulator.customQuestions.plats.frequency.poissonGras.examples',
        'saumon, thon, sardine, maquereau'
      ),
    },
    poissonBlanc: {
      title: t(
        'simulator.customQuestions.plats.frequency.poissonBlanc',
        'Poisson blanc'
      ),
      examples: t(
        'simulator.customQuestions.plats.frequency.poissonBlanc.examples',
        'cabillaud, colin, sole, poisson pané'
      ),
    },
  }

  const isVegetarian = diet !== 'omnivore'
  const isVegan = diet === 'vegetalien'

  const toggleVegetarian = () => {
    const checked = !isVegetarian
    trackEvent(captureClickPlatsDiet({ option: 'vegetarien', checked }))
    save(checked ? 'vegetarien' : 'omnivore', selection)
  }

  const toggleVegan = () => {
    const checked = !isVegan
    trackEvent(captureClickPlatsDiet({ option: 'vegetalien', checked }))
    save(checked ? 'vegetalien' : 'vegetarien', selection)
  }

  return (
    <div className="w-full max-w-xl">
      <div className="flex flex-col gap-2">
        <DietCheckbox
          id={DEFAULT_FOCUS_ELEMENT_ID}
          checked={isVegetarian}
          onChange={toggleVegetarian}
          label={t(
            'simulator.customQuestions.plats.frequency.vegetarian',
            'Je ne mange ni viande ni poisson'
          )}
        />
        {isVegetarian && (
          <>
            <DietCheckbox
              id="plats-frequency-vegan"
              checked={isVegan}
              onChange={toggleVegan}
              label={t(
                'simulator.customQuestions.plats.frequency.vegan',
                '…ni œufs ni produits laitiers'
              )}
            />
            <p
              role="status"
              className="bg-primary-100 text-primary-900 mt-1 mb-0 rounded-xl px-4 py-3 text-sm md:text-base">
              {isVegan
                ? t(
                    'simulator.customQuestions.plats.frequency.veganMessage',
                    'Votre alimentation sera considérée comme végétalienne (sans aucun produit animal).'
                  )
                : t(
                    'simulator.customQuestions.plats.frequency.vegetarianMessage',
                    'Votre alimentation sera considérée comme végétarienne (avec œufs ou produits laitiers).'
                  )}
            </p>
          </>
        )}
      </div>

      {!isVegetarian && (
        <div className="mt-4">
          {FREQUENCY_ROWS.map((row) => (
            <FrequencyFieldset
              key={row}
              row={row}
              title={rowLabels[row].title}
              examples={rowLabels[row].examples}
              selected={selection[row]}
              onSelect={(bucketId) =>
                save(diet, { ...selection, [row]: bucketId })
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

function FrequencyFieldset({
  row,
  title,
  examples,
  selected,
  onSelect,
}: {
  row: FrequencyRow
  title: string
  examples: string
  selected: FrequencyBucketId | null
  onSelect: (bucketId: FrequencyBucketId) => void
}) {
  const { t } = useClientTranslation()
  // The row's title and icons live on the dish rule, one level above the input.
  const { parent } = useRule(DISH_RULES[row])
  const { icons } = useRule(parent)
  const examplesId = `plats-frequency-${row}-examples`

  // Shown under the row once a frequency is picked: words, not numbers.
  const bucketHints: Record<FrequencyBucketId, string> = {
    never: t('simulator.customQuestions.plats.frequency.hint.never', 'Jamais'),
    rarely: t(
      'simulator.customQuestions.plats.frequency.hint.rarely',
      'Rarement, pas toutes les semaines'
    ),
    oneToTwo: t(
      'simulator.customQuestions.plats.frequency.hint.oneToTwo',
      '1 à 2 fois par semaine'
    ),
    threeToFive: t(
      'simulator.customQuestions.plats.frequency.hint.threeToFive',
      'Un jour sur deux environ'
    ),
    sixToNine: t(
      'simulator.customQuestions.plats.frequency.hint.sixToNine',
      'Environ une fois par jour'
    ),
    tenToFourteen: t(
      'simulator.customQuestions.plats.frequency.hint.tenToFourteen',
      'Midi et soir, ou presque'
    ),
  }

  // Read by screen readers: the range in full, then the hint when it adds something.
  const bucketAriaLabels: Record<FrequencyBucketId, string> = {
    never: t('simulator.customQuestions.plats.frequency.aria.never', 'Jamais'),
    rarely: t(
      'simulator.customQuestions.plats.frequency.aria.rarely',
      'Moins d’une fois par semaine, rarement'
    ),
    oneToTwo: t(
      'simulator.customQuestions.plats.frequency.aria.oneToTwo',
      '1 à 2 fois par semaine'
    ),
    threeToFive: t(
      'simulator.customQuestions.plats.frequency.aria.threeToFive',
      '3 à 5 fois par semaine, un jour sur deux environ'
    ),
    sixToNine: t(
      'simulator.customQuestions.plats.frequency.aria.sixToNine',
      '6 à 9 fois par semaine, environ une fois par jour'
    ),
    tenToFourteen: t(
      'simulator.customQuestions.plats.frequency.aria.tenToFourteen',
      '10 à 14 fois par semaine, midi et soir ou presque'
    ),
  }

  return (
    <fieldset
      aria-describedby={examplesId}
      className="m-0 min-w-0 border-0 border-t border-gray-200 px-0 pt-4 pb-2">
      <legend className="float-left w-full p-0 text-base font-bold">
        {title}{' '}
        {icons && (
          <Emoji className="inline-flex items-center leading-tight">
            {icons}
          </Emoji>
        )}
      </legend>
      <p
        id={examplesId}
        className="clear-both mb-2 pt-0.5 text-sm text-slate-600">
        {examples}
      </p>

      <div className="grid grid-cols-6 overflow-hidden rounded-xl border border-slate-500">
        {FREQUENCY_BUCKETS.map((bucket, index) => {
          const isSelected = selected === bucket.id

          return (
            <label
              key={bucket.id}
              className={cn(
                'relative flex h-12 cursor-pointer items-center justify-center text-sm transition-colors md:text-base',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset',
                index > 0 && 'border-l border-slate-500',
                isSelected
                  ? 'bg-primary-700 hover:bg-primary-800 font-bold text-white has-[:focus-visible]:ring-white'
                  : 'hover:bg-primary-50 has-[:focus-visible]:ring-primary-700 bg-white font-medium text-slate-950'
              )}>
              <input
                type="radio"
                className="sr-only"
                name={`plats-frequency-${row}`}
                value={bucket.id}
                checked={isSelected}
                onChange={() => onSelect(bucket.id)}
                aria-label={bucketAriaLabels[bucket.id]}
                data-testid={`plats-frequency-${row}-${bucket.id}`}
              />
              <span aria-hidden="true">{bucket.shortLabel}</span>
            </label>
          )
        })}
      </div>

      <p
        aria-hidden="true"
        className="text-primary-800 mt-2 mb-0 min-h-5 text-sm font-medium">
        {selected ? bucketHints[selected] : null}
      </p>
    </fieldset>
  )
}

function DietCheckbox({
  id,
  checked,
  onChange,
  label,
}: {
  id: string
  checked: boolean
  onChange: () => void
  label: string
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'relative flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-2 text-left transition-colors',
        'has-[:focus-visible]:ring-primary-700 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-offset-2',
        checked
          ? 'border-primary-700 text-primary-900'
          : 'hover:bg-primary-50 border-slate-500 text-slate-950'
      )}>
      <input
        id={id}
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={onChange}
      />
      <span
        aria-hidden="true"
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border-2',
          checked
            ? 'border-primary-700 bg-primary-700'
            : 'border-slate-500 bg-white'
        )}>
        {checked && (
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round">
            <path d="M2 6.5l2.5 2.5L10 3.5" />
          </svg>
        )}
      </span>
      <span className="text-sm md:text-base">{label}</span>
    </label>
  )
}
