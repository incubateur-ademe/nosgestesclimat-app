'use client'

import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import type { Dispatch, SetStateAction } from 'react'
import { createContext } from 'react'

export type User = UserSession & {
  name?: string
}

export type Tutorials = Record<string, boolean>

interface UserContextType {
  user: User | null
  setUser: Dispatch<SetStateAction<User | null>>
  tutorials: Tutorials
  setTutorials: Dispatch<SetStateAction<Tutorials>>
}

export default createContext<UserContextType>({
  user: null,
  setUser: () => {},
  tutorials: {},
  setTutorials: () => {},
})
