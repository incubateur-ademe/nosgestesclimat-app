import FunFactCard, {
  defaultFunFactsRules,
} from '@/components/organisations/orgaStatistics/funFacts/FunFactCard'
import StatisticsBlocks from '@/components/organisations/orgaStatistics/StatisticsBlocks'
import Trans from '@/components/translation/trans/TransServer'
import { getCachedRules } from '@/helpers/modelFetching/getCachedRules'
import { getRuleTitle } from '@/helpers/publicodes/getRuleTitle'
import type { GroupDisplayInfo } from '@/helpers/server/model/utils/getGroupDisplayInfo'
import type { Locale } from '@/i18nConfig'
import { getPollResult } from '@/services/polls/get-poll-result'
import GroupThankYouBlock from '../GroupThankYouBlock'
import CollectiveTestSection from './CollectiveTestSection'

interface Props {
  poll: Extract<GroupDisplayInfo, { type: 'poll' }>
  locale: Locale
  userFootprint: number
}

export default async function PollResultsSection({
  poll,
  locale,
  userFootprint,
}: Props) {
  const [pollResult, rules] = await Promise.all([
    getPollResult({
      organisationSlug: poll.organisation.slug,
      pollIdOrSlug: poll.slug,
    }).catch(() => null),
    getCachedRules({ locale }),
  ])

  if (!pollResult) return <GroupThankYouBlock group={poll} />

  const { participantsCount, anonymity, stats, isAdmin } = pollResult
  const funFacts = anonymity.isReached ? stats?.funFacts : null

  return (
    <CollectiveTestSection
      testId="poll-confirmation-block"
      href={poll.href}
      name={poll.name}
      subtitle={
        <Trans
          i18nKey="results.pollResults.organisedBy"
          values={{ organisationName: poll.organisation.name }}>
          Organisé par {'{{organisationName}}'}
        </Trans>
      }
      cta={
        <Trans i18nKey="results.pollResults.cta">
          Voir les résultats de la campagne
        </Trans>
      }>
      <div className="relative flex flex-col gap-4">
        <StatisticsBlocks
          participantsCount={participantsCount}
          anonymity={anonymity}
          computedResults={stats?.computedResults ?? null}
          isAdmin={isAdmin}
          userFootprint={userFootprint}
        />

        {funFacts && (
          // Titles and icons read on the server, to avoid shipping the model
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {Object.entries(defaultFunFactsRules).map(([key, dottedName]) => {
              const rule = rules[dottedName]
              return (
                rule && (
                  <FunFactCard
                    key={key}
                    icons={rule.icônes}
                    title={getRuleTitle({ ...rule, dottedName })}
                    value={funFacts[key as keyof typeof funFacts]}
                  />
                )
              )
            })}
          </ul>
        )}
      </div>
    </CollectiveTestSection>
  )
}
