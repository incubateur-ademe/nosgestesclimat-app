'use client'

import Link from '@/components/Link'
import BilanChart from '@/components/charts/BilanChart'
import { RULES_TO_HIDE } from '@/constants/documentation'
import BlockSkeleton from '@/design-system/layout/BlockSkeleton'
import Markdown from '@/design-system/utils/Markdown'
import { useLocale } from '@/hooks/useLocale'
import { useOptionalSimulator } from '@/providers/simulator/SimulatorProvider'
import { RulePage } from '@publicodes/react-ui'
import Head from 'next/head'

const DocumentationLink = ({
  children,
  to,
}: {
  children: React.ReactNode
  to?: string
}) => <Link href={to || ''}>{children}</Link>

const DocumentationText = ({ children }: { children: string }) => (
  <>
    <Markdown>
      {children
        .replaceAll('<RavijenChart/>', '')
        .replaceAll('<RavijenChartSocietaux/>', '')}
    </Markdown>
    {children.includes('<RavijenChart/>') && <BilanChart />}
  </>
)

interface Props {
  slugs: string[]
}
export default function DocumentationClient({ slugs }: Props) {
  const locale = useLocale()

  const path = decodeURI(slugs.join('/'))
  const documentationPath = '/documentation'

  const simulator = useOptionalSimulator()

  const isPending = !simulator
  if (isPending) {
    return <BlockSkeleton />
  }

  return (
    <RulePage
      language={locale}
      rulePath={path ?? ''}
      engine={simulator.engine}
      documentationPath={documentationPath}
      searchBar={true}
      rulesToHide={Array.from(RULES_TO_HIDE)}
      renderers={{
        Head,
        Link: DocumentationLink,
        Text: DocumentationText,
      }}
      mainContentId="main-content"
    />
  )
}
