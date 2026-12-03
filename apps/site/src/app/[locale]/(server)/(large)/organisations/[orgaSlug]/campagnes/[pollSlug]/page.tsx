import SettingsIcon from '@/components/icons/SettingsIcon'
import OrganisationFilAriane from '@/components/layout/FilAriane'
import PollStatistics from '@/components/organisations/PollStatistics'
import Trans from '@/components/translation/trans/TransServer'
import {
  END_PAGE_PATH,
  MON_ESPACE_RESULTS_DETAIL_PATH,
} from '@/constants/urls/paths'
import ButtonLinkServer from '@/design-system/buttons/ButtonLinkServer'
import GoBackLink from '@/design-system/inputs/GoBackLink'
import Subtitle from '@/design-system/layout/Subtitle'
import Title from '@/design-system/layout/Title'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { getUserSession } from '@/services/auth/get-user-session'
import { getPollResult } from '@/services/polls/get-poll-result'
import dayjs from 'dayjs'
import CommunicationKit from './_components/CommunicationKit'
import ShareSection from './_components/ShareSection'
import FootprintDistribution from './_components/footPrintDistribution/FootprintDistribution'
import WaterFootprintSection from './_components/waterFootprint/WaterFootprintSection'

export default async function CampagnePage({
  params,
}: PageProps<'/[locale]/organisations/[orgaSlug]/campagnes/[pollSlug]'>) {
  const { orgaSlug, pollSlug } = await params

  const {
    poll,
    participantsCount,
    anonymity,
    userParticipation,
    cooldownSeconds,
    stats,
    isAdmin,
  } = await getPollResult({
    organisationSlug: orgaSlug,
    pollIdOrSlug: pollSlug,
  })

  const { t } = await getServerTranslation()

  // Participants come from their results page: the breadcrumb is for admins
  const isParticipant = !isAdmin && userParticipation !== null

  const user = isParticipant ? await getUserSession() : null

  return (
    <>
      {isParticipant ? (
        <GoBackLink
          className="mb-8 font-bold"
          backInHistory
          href={
            user?.isAuth
              ? MON_ESPACE_RESULTS_DETAIL_PATH.replace(
                  ':simulationId',
                  userParticipation.id
                )
              : END_PAGE_PATH
          }
        />
      ) : (
        <OrganisationFilAriane
          organisation={poll.organisation}
          poll={poll}
          t={t}
          isAdmin={isAdmin}
        />
      )}
      <div className="mb-4 flex flex-col justify-between md:flex-nowrap">
        <div className="flex flex-col items-start justify-between sm:flex-row md:items-center">
          <Title className="mb-2">
            <span className="text-primary-700">{poll.name}</span>
          </Title>
          <Subtitle>
            <span>
              <Trans>Test collectif créé par</Trans>{' '}
              <strong className="text-primary-700">
                {poll.organisation.name}
              </strong>
              <Trans>, le</Trans> {dayjs(poll.createdAt).format('DD/MM/YYYY')}
            </span>
          </Subtitle>
          {isAdmin && (
            <div>
              <ButtonLinkServer
                href={`/organisations/${orgaSlug}/campagnes/${pollSlug}/parametres`}
                variant="outlined"
                size="sm"
                data-testid="poll-admin-section-see-parameters-button"
                className="flex items-center">
                <SettingsIcon className="fill-primary-700 mr-2" />

                <Trans>Voir les paramètres</Trans>
              </ButtonLinkServer>
            </div>
          )}
        </div>

        <div className="mt-8">
          {isAdmin && participantsCount <= 0 && (
            <ShareSection
              className="mt-0"
              poll={poll}
              title={<Trans>C'est prêt ! Voici votre lien à partager</Trans>}
            />
          )}

          {isAdmin && participantsCount === 0 && <CommunicationKit />}

          <PollStatistics
            participantsCount={participantsCount}
            anonymity={anonymity}
            cooldownSeconds={cooldownSeconds}
            computedResults={stats?.computedResults ?? null}
            funFacts={stats?.funFacts ?? null}
            title={<Trans>Résultats de votre test collectif</Trans>}
            poll={poll}
            isAdmin={isAdmin}
            userFootprint={userParticipation?.computedResults.carbone.bilan}
          />

          <FootprintDistribution
            computedResults={stats?.computedResults ?? null}
            userComputedResults={userParticipation?.computedResults}
            participantsCount={participantsCount}
            organisationName={poll.organisation.name}
            isAdmin={isAdmin}
          />

          <WaterFootprintSection
            computedResults={stats?.computedResults ?? null}
            participantsCount={participantsCount}
          />

          {isAdmin && participantsCount > 0 && (
            <>
              <ShareSection poll={poll} />
              <CommunicationKit />
            </>
          )}
        </div>
      </div>
    </>
  )
}
