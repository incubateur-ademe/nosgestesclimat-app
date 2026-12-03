import { findOwnParticipant } from '@/app/[locale]/(server)/(large)/amis/_helpers/findOwnParticipant'
import InviteBlock from '@/app/[locale]/(server)/(large)/amis/resultats/_components/groupResults/InviteBlock'
import Ranking from '@/app/[locale]/(server)/(large)/amis/resultats/_components/groupResults/Ranking'
import Trans from '@/components/translation/trans/TransServer'
import { carboneMetric } from '@/constants/model/metric'
import Emoji from '@/design-system/utils/Emoji'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { getGroup } from '@/helpers/server/model/groups'
import type { GroupDisplayInfo } from '@/helpers/server/model/utils/getGroupDisplayInfo'
import { getUserSession } from '@/services/auth/get-user-session'
import GroupThankYouBlock from '../GroupThankYouBlock'
import CollectiveTestSection from './CollectiveTestSection'

export default async function GroupRankingSection({
  group: groupInfo,
}: {
  group: GroupDisplayInfo
}) {
  const user = await getUserSession()
  const group = user
    ? await getGroup({ groupId: groupInfo.id }).catch(() => null)
    : null

  if (!user || !group || !findOwnParticipant(group, user.id)) {
    return <GroupThankYouBlock group={groupInfo} />
  }

  const { t } = await getServerTranslation()
  const administratorName =
    group.administrator.name ??
    t('groups.results.rankingMember.anonymous', 'Utilisateur anonyme')

  return (
    <CollectiveTestSection
      testId="group-ranking-section"
      href={groupInfo.href}
      name={
        <>
          <Emoji className="mr-1">{group.emoji}</Emoji> {group.name}
        </>
      }
      subtitle={
        <Trans
          i18nKey="results.groupRanking.subtitle"
          values={{
            administratorName,
            count: group.participants.length,
          }}>
          Créé par {'{{administratorName}}'} · {'{{count}}'} participant(s)
        </Trans>
      }
      cta={
        <Trans i18nKey="results.groupRanking.cta">
          Voir les résultats du groupe
        </Trans>
      }>
      <div>
        <Ranking
          group={group}
          metric={carboneMetric}
          user={user}
          canManageParticipants={false}
        />
        <InviteBlock group={group} />
      </div>
    </CollectiveTestSection>
  )
}
