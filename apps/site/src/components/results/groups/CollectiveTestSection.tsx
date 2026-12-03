import Trans from '@/components/translation/trans/TransServer'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import Title from '@/design-system/layout/Title'
import type { ReactNode } from 'react'

interface Props {
  name: ReactNode
  subtitle: ReactNode
  href: string
  cta: ReactNode
  testId: string
  children: ReactNode
}

/** "Votre test collectif" section of the results page, below the footprint breakdown */
export default function CollectiveTestSection({
  name,
  subtitle,
  href,
  cta,
  testId,
  children,
}: Props) {
  return (
    <section className="mb-8 flex flex-col gap-5 md:mb-12" data-testid={testId}>
      <div className="flex flex-col gap-2">
        <Title tag="h2" size="md" className="mb-0">
          <Trans i18nKey="results.groupRanking.title">
            Les résultats de votre groupe
          </Trans>
        </Title>
        <div>
          <h3 className="mb-0 text-lg font-bold">{name}</h3>
          <p className="mb-0 text-sm text-gray-700">{subtitle}</p>
        </div>
      </div>

      {children}

      <ButtonLink
        href={href}
        size="md"
        className="mt-6 self-center"
        data-testid="see-group-result-button">
        {cta}
      </ButtonLink>
    </section>
  )
}
