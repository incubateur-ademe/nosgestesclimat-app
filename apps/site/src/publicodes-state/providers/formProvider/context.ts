'use client'

import type { FormFlow } from '@nosgestesclimat/simulator'
import { createContext } from 'react'

export const FormFlowContext = createContext<FormFlow | undefined>(undefined)
