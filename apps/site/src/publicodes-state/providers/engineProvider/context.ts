'use client'

import type { Simulation } from '@/helpers/server/model/simulations'
import type { AnswerDrafts, Simulator } from '@nosgestesclimat/simulator'
import { createContext } from 'react'

export const SimulationContext = createContext<Simulation | undefined>(
  undefined
)

export const SimulatorContext = createContext<Simulator | undefined>(undefined)

export const AnswerDraftsContext = createContext<AnswerDrafts | undefined>(
  undefined
)
