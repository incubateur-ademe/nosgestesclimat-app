'use client'

import type { Simulator } from '@nosgestesclimat/simulator'
import { createContext } from 'react'

export const SimulatorContext = createContext<Simulator | undefined>(undefined)
