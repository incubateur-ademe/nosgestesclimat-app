'use client'

import Trans from '@/components/translation/trans/TransClient'
import Markdown from '@/design-system/utils/Markdown'
import { useLocale } from '@/hooks/useLocale'
import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { motion } from 'framer-motion'
import { useMemo } from 'react'

interface Props {
  question: DottedName
  id?: string
}
export default function Warning({ question, id }: Props) {
  const locale = useLocale()
  const simulator = useSimulator()

  const { floor, ceiling, warning, unit } = useMemo(
    () => simulator.getQuestion(question),
    [simulator, question]
  )

  return (
    <motion.div
      id={id}
      initial={{ height: 0, marginBottom: 0, opacity: 0 }}
      animate={{ height: 'auto', marginBottom: '1rem', opacity: 1 }}
      exit={{
        height: 0,
        marginBottom: 0,
        opacity: 0,
        transition: { duration: 0.25, ease: 'easeInOut' },
      }}
      className="overflow-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{
          opacity: 1,
          scale: 1,
        }}
        transition={{
          opacity: { duration: 0.2 },
          scale: { duration: 0.2 },
        }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="mb-4 inline-flex flex-col items-start justify-center rounded-xl border-2 border-red-300 bg-red-200 p-2 text-sm">
        {floor && ceiling ? (
          <p>
            <Trans>La valeur pour ce champ est comprise entre</Trans>{' '}
            {floor.toLocaleString(locale)} <Trans>et</Trans> {ceiling}
            &nbsp;<Trans>{unit}</Trans>.
          </p>
        ) : floor ? (
          <p>
            <Trans>La valeur minimum pour ce champ est de</Trans>{' '}
            {floor.toLocaleString(locale)}&nbsp;{unit}.
          </p>
        ) : ceiling ? (
          <p>
            <Trans>La valeur maximum pour ce champ est de</Trans>{' '}
            {ceiling.toLocaleString(locale)}&nbsp;<Trans>{unit}</Trans>.
          </p>
        ) : warning ? (
          <Markdown>{warning}</Markdown>
        ) : null}
      </motion.div>
    </motion.div>
  )
}
