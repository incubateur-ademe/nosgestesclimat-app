'use client'

import type { Tutorials, User } from '@/types/simulation'
import type { Dispatch, SetStateAction } from 'react'
import { createContext } from 'react'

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
