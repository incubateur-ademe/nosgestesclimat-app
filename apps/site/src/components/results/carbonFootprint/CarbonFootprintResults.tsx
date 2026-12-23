import HideInIframe from '@/components/layout/HideInIframe'
import type { GroupDisplayInfo } from '@/helpers/server/model/utils/getGroupDisplayInfo'
import type { Locale } from '@/i18nConfig'
import type { ComputedResults } from '@/types/simulation'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { Tendency } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import Trans from '../../translation/trans/TransServer'
import ActionsBlock from '../ActionsBlock'
import FootprintDetail from '../FootprintDetail'
import GroupThankYouBlock from '../GroupThankYouBlock'
import Objective from '../objective/Objective'
import SaveResultsBlock from '../SaveResultsBlock'
import CarbonFootprintHero from './CarbonFootprintHero'
import FootprintSourceActionCard from './FootprintSourceActionCard'
import FootprintSourcesSection from './FootprintSourcesSection'

interface Props {
  computedResults: ComputedResults
  /** Server-computed footprint sources; `null` keeps the old breakdown */
  footprintSources: FootprintSources | null
  locale: Locale
  hideSaveBlock?: boolean
  tendency?: Tendency
  hasPreviousSimulation?: boolean
  group?: GroupDisplayInfo | null
  trackingContext: ActionTrackingContext
}

export default function CarbonFootprintResults({
  computedResults,
  footprintSources,
  locale,
  hideSaveBlock = false,
  tendency,
  hasPreviousSimulation = false,
  group,
  trackingContext,
}: Props) {
  return (
    <>
      <CarbonFootprintHero
        className="my-8 md:my-12"
        value={computedResults.carbone.bilan}
        tendency={tendency}
      />

      {footprintSources ? (
        <FootprintSourcesSection
          footprintSources={footprintSources}
          actionCards={getActionCards(footprintSources)}
          locale={locale}
          trackingContext={trackingContext}
        />
      ) : (
        <FootprintDetail
          computedResults={computedResults}
          locale={locale}
          metric="carbone"
        />
      )}

      {group && <GroupThankYouBlock group={group} />}

      {!hideSaveBlock && (
        <SaveResultsBlock hasPreviousSimulation={hasPreviousSimulation} />
      )}

      <HideInIframe>
        <Objective carbonFootprint={computedResults.carbone.bilan} />
      </HideInIframe>

      <p className="text-primary-600 mx-auto mb-12 w-2xl max-w-full text-center">
        <Trans i18nKey="carbonResults.objective.description">
          <strong className="md:block">Vous avez votre rôle à jouer.</strong>{' '}
          Nous sommes là pour vous aider.
        </Trans>
      </p>

      <ActionsBlock className="mb-20" />
    </>
  )
}

/**
 * The cards of the actions shown in any source, by action id: rendered here,
 * on the server, as the impact tag and the action link need to be.
 */
const getActionCards = ({ sources }: FootprintSources) =>
  Object.fromEntries(
    sources.flatMap(({ source, actions }) =>
      actions.map((action) => [
        action.id,
        <FootprintSourceActionCard
          key={action.id}
          action={action}
          isSameForEveryone={source.isSameForEveryone}
        />,
      ])
    )
  )
