'use client'

import type { AnswerDrafts, Simulator } from '@nosgestesclimat/simulator'
import { createContext } from 'react'

export const SimulatorContext = createContext<Simulator | undefined>(undefined)

export const AnswerDraftsContext = createContext<AnswerDrafts | undefined>(
  undefined
)
