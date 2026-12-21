import ActionTracker from '@/components/actions/ActionTracker'
import { ThemeBadge } from '@/components/actions/ThemeBadge'
import ThemeSection from '@/components/actions/ThemeSection'
import type { ActionFrom } from '@/components/actions/types/actions'
import Trans from '@/components/translation/trans/TransServer'
import { noIndexObject } from '@/constants/metadata'
import {
  ACTION_DETAIL_PATH,
  ACTIONS_MY_PLAN_PATH,
  ACTIONS_PATH,
  ACTIONS_SUGGESTED_PATH,
  END_PAGE_PATH,
} from '@/constants/urls/paths'
import GoBackLink from '@/design-system/inputs/GoBackLink'
import Markdown from '@/design-system/utils/Markdown'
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
import { formatImpact } from './_components/_helpers/format-impact'
import { ActionCommitmentBar } from './_components/ActionCommitmentBar'
import ActionDetailJSONLD from './_components/ActionDetailJSONLD'
import { ActionMedia } from './_components/ActionMedia'
import { Section, SectionBody, SectionTitle } from './_components/Section'

const SECTION_ID_I_UNDERSTAND = 'je-comprends'
const SECTION_ID_I_ACT = 'j-agis'
const SECTION_ID_I_BENEFIT = 'j-y-gagne'
const SECTION_ID_FURTHER_READING = 'a-decouvrir-aussi'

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

  const isThemeSectionDisplayed = otherThemeActions.length > 0

  return (
    <div className="pt-2 pb-36">
      <ActionTracker eventName="consulted" action={action} />
      <ActionDetailJSONLD action={action} />

      <div className="mx-auto flex w-full max-w-170 flex-col gap-14">
        <header className="flex flex-col gap-4">
          <GoBackLink
            href={
              from && from in FROM_PATH_MAP
                ? FROM_PATH_MAP[from]
                : FROM_PATH_MAP.index
            }
            className="self-start text-lg!"
          />
          <ThemeBadge theme={action.theme} className="self-start" />
          <h1 className="mb-0 text-[2rem]/10 font-bold md:text-[2.5rem]/12">
            {action.title}
          </h1>
          {action.assessment?.impact ? (
            <HeaderImpact impact={action.assessment.impact} locale={locale} />
          ) : null}
        </header>

        <Section id={SECTION_ID_I_UNDERSTAND}>
          <SectionTitle color="primary">
            <Trans i18nKey="actions.detailPage.sections.understand">
              Je comprends l'enjeu
            </Trans>
          </SectionTitle>
          <SectionBody>
            <Markdown omitMarginTopOnFirstElement>
              {action.longDescription}
            </Markdown>
          </SectionBody>
        </Section>

        {action.media ? (
          <ActionMedia media={action.media} locale={locale} />
        ) : null}

        {action.tips ? (
          <Section id={SECTION_ID_I_ACT}>
            <SectionTitle color="yellow">
              <Trans i18nKey="actions.detailPage.sections.act">J'agis</Trans>
            </SectionTitle>
            <SectionBody>
              <Markdown omitMarginTopOnFirstElement>{action.tips}</Markdown>
            </SectionBody>
          </Section>
        ) : null}

        {action.financialIncentives ? (
          <Section id={SECTION_ID_I_BENEFIT}>
            <SectionTitle color="green">
              <Trans i18nKey="actions.detailPage.sections.incentives">
                J'y gagne
              </Trans>
            </SectionTitle>
            <SectionBody>
              <Markdown omitMarginTopOnFirstElement>
                {action.financialIncentives}
              </Markdown>
            </SectionBody>
          </Section>
        ) : null}

        {isThemeSectionDisplayed ? (
          <ThemeSection
            theme={action.theme}
            actions={otherThemeActions}
            from={from}
            trackingSource="cross-sell"
            title={
              <Trans i18nKey="actions.detailPage.sections.otherThemeActions.title">
                Découvrez d’autres actions pour réduire votre empreinte
              </Trans>
            }
          />
        ) : null}

        {action.furtherExplore ? (
          <Section id={SECTION_ID_FURTHER_READING}>
            <SectionTitle color="blue">
              <Trans i18nKey="actions.detailPage.sections.furtherReading">
                À découvrir aussi
              </Trans>
            </SectionTitle>
            <SectionBody>
              <Markdown omitMarginTopOnFirstElement>
                {action.furtherExplore}
              </Markdown>
            </SectionBody>
          </Section>
        ) : null}
      </div>

      <ActionCommitmentBar action={action} locale={locale} />
    </div>
  )
}

function HeaderImpact({ impact, locale }: { impact: number; locale: Locale }) {
  const { formattedValue, unit, isLowImpact } = formatImpact(impact, locale)

  return (
    <p className="mb-0 text-base/normal text-slate-600 [&>span]:font-bold [&>span]:whitespace-nowrap [&>span]:text-slate-900">
      {isLowImpact ? (
        <Trans
          i18nKey="actions.detailPage.impact.lessThan"
          values={{ formattedValue, unit }}>
          {'Moins de '}
          <span>{'{{formattedValue}} {{unit}} CO₂e/an'}</span>
          {' sur votre empreinte'}
        </Trans>
      ) : (
        <Trans
          i18nKey="actions.detailPage.impact.upTo"
          values={{ formattedValue, unit }}>
          {'Jusqu’à '}
          <span>{'{{formattedValue}} {{unit}} CO₂e/an'}</span>
          {' sur votre empreinte'}
        </Trans>
      )}
    </p>
  )
}
