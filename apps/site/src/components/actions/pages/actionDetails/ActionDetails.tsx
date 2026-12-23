import ActionTracker from '@/components/actions/ActionTracker'
import ThemeSection from '@/components/actions/ThemeSection'
import type { ActionFrom } from '@/components/actions/types/actions'
import Trans from '@/components/translation/trans/TransServer'
import Emoji from '@/design-system/utils/Emoji'
import Markdown from '@/design-system/utils/Markdown'
import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import type { Locale } from '@/i18nConfig'
import type { Theme } from '@/types/themes'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { MaybePersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import { ActionMedia } from './ActionMedia'
import { Section, SectionTitle } from './Section'

const SECTION_ID_I_UNDERSTAND = 'je-comprends'
const SECTION_ID_I_ACT = 'j-agis'
const SECTION_ID_I_BENEFIT = 'j-y-gagne'
const SECTION_ID_FURTHER_READING = 'a-decouvrir-aussi'

interface Props {
  action: MaybePersonalizedAction
  otherThemeActions: MaybePersonalizedAction[]
  locale: Locale
  from?: ActionFrom
  /** Where and how the action is displayed, for tracking attribution */
  trackingContext: ActionTrackingContext
  /** Rendered between the header and the sections, e.g. the commitment banner */
  afterHeader?: React.ReactNode
}

/**
 * Action details, shared by the action page and the action drawer.
 */
export function ActionDetails({
  action,
  otherThemeActions,
  locale,
  from,
  trackingContext,
  afterHeader,
}: Props) {
  const themeClasses = classNames[action.theme.key]

  // The theme section spans the whole grid width, so it starts a new row: the
  // sections around it can no longer be paired two by two.
  const isThemeSectionDisplayed = otherThemeActions.length > 0
  const halfWidthSectionClassName =
    isThemeSectionDisplayed && !(action.tips && action.financialIncentives)
      ? 'md:col-span-full'
      : ''

  return (
    <>
      <ActionTracker
        eventName="consulted"
        action={action}
        trackingContext={trackingContext}
      />
      <header
        className={cn('mb-10 rounded-2xl border p-5', themeClasses.header)}>
        <p
          className={cn(
            'mb-0 text-sm leading-normal font-bold',
            themeClasses.themeColor
          )}>
          <Emoji className="mr-1 text-lg leading-5.25">
            {action.theme.emoji}
          </Emoji>
          {action.theme.title}
        </p>
        <h1 className="mb-0 text-3xl leading-11 md:text-4xl md:leading-14">
          {action.title}
        </h1>
        {action.assessment?.impact ? (
          <div className="mt-4 flex items-start">
            <div
              className={`rounded-xl border px-5 py-2 ${themeClasses.impactBorder}`}>
              <p
                className={`mb-0 text-sm/normal font-bold ${themeClasses.impactColor}`}>
                <Trans i18nKey="actions.detailPage.impact.title">
                  Réduction max sur votre empreinte
                </Trans>
              </p>
              <p className="text-sm/normal font-bold text-slate-600">
                <Impact
                  impact={action.assessment.impact}
                  locale={locale}
                  themeKey={action.theme.key}
                />
              </p>
            </div>
          </div>
        ) : null}
      </header>

      {afterHeader}

      <div className="mb-10 grid gap-10 md:grid-cols-2 [&>*:last-child:nth-child(even)]:col-span-full">
        <Section
          id={SECTION_ID_I_UNDERSTAND}
          className="flex scroll-mt-24 flex-col gap-5 md:col-span-full md:flex-row">
          <div className={action.media ? 'flex-1/2' : ''}>
            <SectionTitle color="primary">
              <Trans i18nKey="actions.detailPage.sections.understand">
                Je comprends l'enjeu
              </Trans>
            </SectionTitle>
            <Markdown omitMarginTopOnFirstElement>
              {action.longDescription}
            </Markdown>
          </div>
          {action.media ? (
            <ActionMedia
              media={action.media}
              locale={locale}
              className="flex-1/2"
            />
          ) : null}
        </Section>
        {action.tips ? (
          <Section
            id={SECTION_ID_I_ACT}
            className={cn('scroll-mt-24', halfWidthSectionClassName)}>
            <SectionTitle color="yellow">
              <Trans i18nKey="actions.detailPage.sections.act">J'agis</Trans>
            </SectionTitle>
            <Markdown omitMarginTopOnFirstElement>{action.tips}</Markdown>
          </Section>
        ) : null}
        {action.financialIncentives ? (
          <Section
            id={SECTION_ID_I_BENEFIT}
            className={cn('scroll-mt-24', halfWidthSectionClassName)}>
            <SectionTitle color="green">
              <Trans i18nKey="actions.detailPage.sections.incentives">
                J'y gagne
              </Trans>
            </SectionTitle>
            <Markdown omitMarginTopOnFirstElement>
              {action.financialIncentives}
            </Markdown>
          </Section>
        ) : null}
        {isThemeSectionDisplayed ? (
          <ThemeSection
            theme={action.theme}
            actions={otherThemeActions}
            from={from}
            trackingSource="cross-sell"
            trackingContext={trackingContext}
            className="md:col-span-full"
            title={
              <Trans i18nKey="actions.detailPage.sections.otherThemeActions.title">
                Découvrez d’autres actions pour réduire votre empreinte
              </Trans>
            }
          />
        ) : null}
        {action.furtherExplore ? (
          <Section
            id={SECTION_ID_FURTHER_READING}
            className={cn(
              'scroll-mt-24',
              isThemeSectionDisplayed && 'md:col-span-full'
            )}>
            <SectionTitle color="blue">
              <Trans i18nKey="actions.detailPage.sections.furtherReading">
                À découvrir aussi
              </Trans>
            </SectionTitle>
            <Markdown omitMarginTopOnFirstElement>
              {action.furtherExplore}
            </Markdown>
          </Section>
        ) : null}
      </div>
    </>
  )
}

const classNames: Record<
  Theme['key'],
  Record<'header' | 'themeColor' | 'impactBorder' | 'impactColor', string>
> = {
  food: {
    header: 'bg-alimentation-50 border-alimentation-200',
    themeColor: 'text-alimentation-800',
    impactBorder: 'border-alimentation-300',
    impactColor: 'text-alimentation-800',
  },
  transport: {
    header: 'bg-transport-50 border-transport-200',
    themeColor: 'text-transport-800',
    impactBorder: 'border-transport-300',
    impactColor: 'text-transport-800',
  },
  housing: {
    header: 'bg-logement-50 border-logement-200',
    themeColor: 'text-logement-800',
    impactBorder: 'border-logement-300',
    impactColor: 'text-logement-800',
  },
  societal_services: {
    header: 'bg-servicessocietaux-50 border-servicessocietaux-200',
    themeColor: 'text-servicessocietaux-800',
    impactBorder: 'border-servicessocietaux-300',
    impactColor: 'text-servicessocietaux-800',
  },
  misc: {
    header: 'bg-divers-50 border-divers-200',
    themeColor: 'text-divers-800',
    impactBorder: 'border-divers-300',
    impactColor: 'text-divers-800',
  },
}

function Impact({
  impact,
  locale,
  themeKey,
}: {
  impact: number
  locale: Locale
  themeKey: Theme['key']
}) {
  const { formattedValue, unit } = formatFootprint(-1 * Math.max(impact, 100), {
    locale,
    metric: 'carbone',
    unit: 't',
  })

  const text = (
    <Trans
      i18nKey="actions.detailPage.impact.value"
      values={{
        formattedValue,
        unit,
      }}>
      <span
        className={`mr-1 text-[40px]/normal font-extrabold ${classNames[themeKey].impactColor}`}>
        {'{{formattedValue}}'}
      </span>{' '}
      {'{{unit}}'} CO<sub>2</sub>e / an
    </Trans>
  )

  if (impact < 100) {
    // Need to have "<" outside otherwise i18next keeps escaping it
    return (
      <>
        <span
          className={`text-[40px]/normal font-extrabold ${classNames[themeKey].impactColor}`}>
          {'< '}
        </span>
        {text}
      </>
    )
  }

  return text
}
