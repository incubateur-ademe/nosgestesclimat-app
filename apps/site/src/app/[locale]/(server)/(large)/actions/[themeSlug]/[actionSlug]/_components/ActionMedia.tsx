import ImpactCO2Iframe from '@/components/iframe/ImpactCO2Iframe'
import type { Locale } from '@/i18nConfig'
import { type ActionMedia as ActionMediaType } from '@nosgestesclimat/core/features/actions/types/action-media'
import { cn } from 'cn'
import Image from 'next/image'

interface MediaProps extends React.ComponentPropsWithoutRef<'figure'> {
  media: ActionMediaType
  locale: Locale
}

/**
 * Impact CO2's resizer no longer reports the height of its widgets, so the
 * iframe would stay at its default 150px. A minimum height per widget keeps
 * the whole widget visible; the resizer still takes over if it answers again.
 */
const IMPACT_CO2_MIN_HEIGHT_CLASSNAMES: Record<string, string> = {
  infographie: '[&_iframe]:min-h-[880px]! md:[&_iframe]:min-h-[800px]!',
  transport: '[&_iframe]:min-h-[1120px]! md:[&_iframe]:min-h-[1060px]!',
  'comparateur/etiquette':
    '[&_iframe]:min-h-[420px]! md:[&_iframe]:min-h-[380px]!',
}
const DEFAULT_IMPACT_CO2_MIN_HEIGHT_CLASSNAME = '[&_iframe]:min-h-144!'

function getImpactCO2MinHeightClassName(type: string) {
  return (
    IMPACT_CO2_MIN_HEIGHT_CLASSNAMES[type.replace(/^\/+/, '')] ??
    DEFAULT_IMPACT_CO2_MIN_HEIGHT_CLASSNAME
  )
}

export function ActionMedia({
  media,
  locale,
  className,
  ...props
}: MediaProps) {
  return (
    <figure className={cn('flex flex-col gap-3', className)} {...props}>
      {(() => {
        switch (media.type) {
          case 'impact_co2':
            return (
              // Compensate widget's inner iframe margins
              <div
                className={cn(
                  '[&_iframe]:-my-4! md:[&_iframe]:-my-8!',
                  getImpactCO2MinHeightClassName(media.data.type)
                )}>
                <ImpactCO2Iframe
                  type={media.data.type}
                  locale={locale}
                  title={media.title}
                  hideButtons
                  options={media.data.options}
                />
              </div>
            )
          case 'image':
            // TODO: improve image handling (size, placeholder, performance, etc.)
            // https://www.notion.so/accelerateur-transition-ecologique-ademe/Support-des-images-dans-le-d-tail-d-une-action-35e6523d57d7800898befc3e63f77395
            return (
              <Image
                src={media.src}
                alt={media.alt}
                width={100}
                height={100}
                className="w-full rounded-lg"
              />
            )
          default:
            media satisfies never
            return null
        }
      })()}
      <figcaption className="text-center text-sm/normal text-slate-600 md:-order-1">
        {media.title}
      </figcaption>
    </figure>
  )
}
