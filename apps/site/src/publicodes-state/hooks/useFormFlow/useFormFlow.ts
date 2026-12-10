'use client'

import { FormFlowContext } from '@/publicodes-state/providers/formProvider/context'
import type { FormFlow } from '@nosgestesclimat/simulator'
import { useContext } from 'react'

/** Active URL-driven form flow; throws outside FormFlowProvider or before client load. */
export default function useFormFlow(): FormFlow {
  const flow = useContext(FormFlowContext)
  if (!flow) {
    throw new Error(
      'useFormFlow() requires an active FormFlowProvider. Use useOptionalFormFlow() where the form flow may be absent, e.g. during server rendering or loading skeletons.'
    )
  }
  return flow
}

/** Form flow, or undefined outside FormFlowProvider or during server rendering. */
export function useOptionalFormFlow(): FormFlow | undefined {
  return useContext(FormFlowContext)
}
