import DownArrow from '@/components/icons/DownArrow'
import Trans from '@/components/translation/trans/TransServer'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import type { GroupDisplayInfo } from '@/helpers/server/model/utils/getGroupDisplayInfo'

interface Props {
  group: GroupDisplayInfo
}

export default function GroupThankYouBlock({ group }: Props) {
  const groupName = group.name
  return (
    <section
      className="mb-8 flex flex-col items-center rounded-2xl bg-pink-100 px-8 py-12 text-center md:mb-12"
      data-testid="poll-confirmation-block">
      <h2 className="mb-3 max-w-2xl text-xl font-bold md:text-2xl">
        {group.type === 'group' ? (
          <Trans
            i18nKey="results.groupThankYou.title.friends"
            values={{ groupName }}>
            Où vous situez-vous dans le groupe{' '}
            <br className="hidden md:inline" />
            <span className="text-secondary-700">
              « {{ groupName } as unknown as React.ReactElement} »
            </span>{' '}
            ?
          </Trans>
        ) : (
          <Trans
            i18nKey="results.groupThankYou.title.organisation"
            values={{ groupName }}>
            Où vous situez-vous parmi les participants de{' '}
            <br className="hidden md:inline" />
            <span className="text-secondary-700">
              « {{ groupName } as unknown as React.ReactElement} »
            </span>{' '}
            ?
          </Trans>
        )}
      </h2>

      <p className="mb-8 max-w-xl text-lg text-gray-700">
        <Trans i18nKey="results.groupThankYou.description">
          Merci d'avoir fait le test ! Vous pouvez comparer vos résultats à ceux
          du groupe.
        </Trans>
      </p>

      <ButtonLink
        href={group.href}
        color="primary"
        size="lg"
        data-testid="see-group-result-button">
        <Trans i18nKey="results.groupThankYou.cta">
          Voir les résultats du collectif
        </Trans>
        <DownArrow className="ml-2 w-6 -rotate-90" />
      </ButtonLink>
    </section>
  )
}
