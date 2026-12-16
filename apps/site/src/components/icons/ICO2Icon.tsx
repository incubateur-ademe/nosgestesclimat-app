import { cn } from 'cn'

const PICTOGRAMS_URL = 'https://impactco2.fr/icons'

const pictogramUrl = (slug: string) => `${PICTOGRAMS_URL}/${slug}.svg`

interface Props {
  /** The Impact CO₂ slug whose pictogram to show, e.g. `voiturethermique` */
  slug: string
  className?: string
}

/**
 * An Impact CO₂ pictogram, served by impactco2.fr per slug. Decorative: the
 * amount next to it carries the meaning, so `alt` stays empty.
 */
export default function ICO2Icon({ slug, className }: Props) {
  return (
    // A plain img: next/image doesn't optimise SVG anyway
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pictogramUrl(slug)}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      className={cn('block size-12 shrink-0 object-contain', className)}
    />
  )
}
