'use client'

import Trans from '@/components/translation/trans/TransClient'
import Emoji from '@/design-system/utils/Emoji'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'

export default function DishesNumberInfo() {
  const { getNumericValue } = useSimulator()
  const numberRepasVegetalien = getNumericValue(
    'alimentation . déjeuner et dîner . végétalien . saisie nombre'
  )
  const numberRepasVegetarien = getNumericValue(
    'alimentation . déjeuner et dîner . végétarien . saisie nombre'
  )
  const numberRepasViandeRouge = getNumericValue(
    'alimentation . déjeuner et dîner . viande rouge . saisie nombre'
  )
  const numberRepasViandeBlanche = getNumericValue(
    'alimentation . déjeuner et dîner . viande blanche . saisie nombre'
  )
  const numberRepasPoissonGras = getNumericValue(
    'alimentation . déjeuner et dîner . poisson gras . saisie nombre'
  )
  const numberRepasPoissonBlanc = getNumericValue(
    'alimentation . déjeuner et dîner . poisson blanc . saisie nombre'
  )

  const totalNumberOfPlats =
    numberRepasVegetalien +
    numberRepasVegetarien +
    numberRepasViandeRouge +
    numberRepasViandeBlanche +
    numberRepasPoissonGras +
    numberRepasPoissonBlanc

  return (
    <>
      <div aria-live="polite" className="-mt-2 mb-3 text-center text-sm">
        {totalNumberOfPlats !== 14 ? (
          <span className="text-red-700">
            <Trans
              values={{ totalNumberOfPlats }}
              i18nKey="simulator.customQuestions.plats.selection.under_14">
              Vous avez sélectionné{' '}
              <strong>
                {{ totalNumberOfPlats } as unknown as React.ReactNode} repas
              </strong>{' '}
              sur les 14 habituels <Emoji>🍽️</Emoji>
            </Trans>
          </span>
        ) : null}
        {totalNumberOfPlats === 14 ? (
          <span>
            <Trans
              values={{ totalNumberOfPlats }}
              i18nKey="simulator.customQuestions.plats.selection.equal_or_over_14">
              <strong>
                {{ totalNumberOfPlats } as unknown as React.ReactNode} repas
              </strong>{' '}
              par semaine, miam <Emoji>😋</Emoji>
            </Trans>
          </span>
        ) : null}
      </div>
    </>
  )
}
