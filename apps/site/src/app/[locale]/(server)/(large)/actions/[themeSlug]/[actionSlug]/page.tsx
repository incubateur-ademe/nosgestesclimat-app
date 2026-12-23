import { ActionDetails } from '@/components/actions/pages/actionDetails/ActionDetails'
import type { ActionFrom } from '@/components/actions/types/actions'
import { noIndexObject } from '@/constants/metadata'
import {
  ACTION_DETAIL_PATH,
  ACTIONS_MY_PLAN_PATH,
  ACTIONS_PATH,
  ACTIONS_SUGGESTED_PATH,
  END_PAGE_PATH,
} from '@/constants/urls/paths'
import GoBackLink from '@/design-system/inputs/GoBackLink'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import { getLocalizedPath } from '@/helpers/language/getLocalizedPath'
import { getMetadataObject } from '@/helpers/metadata/getMetadataObject'
import type { Locale } from '@/i18nConfig'
import { getActionAlternateLocales } from '@/services/actions/get-action-alternate-locales'
import { getPersonalizedActionDetails } from '@/services/actions/get-personalized-action-details'
import type { DefaultPageProps } from '@/types'
import { toSearchParams } from '@/utils/nextjs/toSearchParams'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ActionCommitmentBanner } from './_components/ActionCommitmentBanner'
import ActionDetailJSONLD from './_components/ActionDetailJSONLD'

const FROM_PATH_MAP: Record<ActionFrom, string> = {
  'mes-suggestions': ACTIONS_SUGGESTED_PATH,
  index: ACTIONS_PATH,
  'mon-plan': ACTIONS_MY_PLAN_PATH,
  fin: END_PAGE_PATH,
}

type Props = DefaultPageProps<{
  params: { themeSlug: string; actionSlug: string }
  searchParams: { from?: ActionFrom }
}>

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { params } = props
  const { locale, actionSlug } = await params

  const { t } = await getServerTranslation()
  const [actionDetails, alternateLocales] = await Promise.all([
    getPersonalizedActionDetails(actionSlug, locale),
    getActionAlternateLocales(actionSlug),
  ])

  if (!actionDetails) {
    return getMetadataObject({
      locale,
      title: t('actions.detailPage.404.title'),
      description: t('actions.detailPage.404.description'),
      robots: noIndexObject,
    })
  }

  const { action } = actionDetails

  const languages: Partial<Record<Locale, string>> = {}
  for (const [loc, alternate] of Object.entries(alternateLocales)) {
    languages[loc as Locale] = ACTION_DETAIL_PATH(
      alternate.themeSlug,
      alternate.actionSlug
    )
  }

  return getMetadataObject({
    locale,
    title: action.metadata.title ?? action.title,
    description: action.metadata.description ?? action.longDescription,
    alternates: {
      canonical: ACTION_DETAIL_PATH(action.theme.slug, action.slug),
      languages,
    },
  })
}

export default async function ActionPage({ params, searchParams }: Props) {
  const { locale, themeSlug, actionSlug } = await params
  const resolvedSearchParams = await searchParams
  const from = resolvedSearchParams?.from
  const [actionDetails, alternateLocales] = await Promise.all([
    getPersonalizedActionDetails(actionSlug, locale),
    getActionAlternateLocales(actionSlug),
  ])

  if (!actionDetails) {
    // The slug may belong to another locale (e.g. a shared URL with the wrong
    // language prefix): redirect to the localized path when a translation
    // exists for the page locale
    const alternate = alternateLocales[locale]

    if (alternate) {
      const search = toSearchParams(resolvedSearchParams).toString()

      redirect(
        getLocalizedPath(
          locale,
          `${ACTION_DETAIL_PATH(alternate.themeSlug, alternate.actionSlug)}${search ? `?${search}` : ''}`
        )
      )
    }

    notFound()
  }

  const { action, otherThemeActions } = actionDetails

  if (action.theme.slug !== themeSlug) notFound()

  return (
    <div className="pt-2">
      <ActionDetailJSONLD action={action} />
      <GoBackLink
        href={
          from && from in FROM_PATH_MAP
            ? FROM_PATH_MAP[from]
            : FROM_PATH_MAP.index
        }
        className="mb-10"
      />
      <ActionDetails
        action={action}
        otherThemeActions={otherThemeActions}
        locale={locale}
        from={from}
        trackingContext={{ from: 'action_details_page', displayMode: 'page' }}
        afterHeader={<ActionCommitmentBanner action={action} />}
      />
    </div>
  )
}
