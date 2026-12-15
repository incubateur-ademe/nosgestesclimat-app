'use client'

import { useState, type PropsWithChildren } from 'react'

import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import UserContext from './context'
import usePersistentTutorials from './hooks/usePersistentTutorials'

interface Props {
  /**
   * The localstorage key in use
   */
  storageKey?: string
  userSession: UserSession
}
export default function UserProvider({
  children,
  userSession,
}: PropsWithChildren<Props>) {
  const [user, setUser] = useState(userSession)

  const { tutorials, setTutorials } = usePersistentTutorials()

  return (
    <UserContext.Provider
      value={{
        user,
        setUser,
        tutorials,
        setTutorials,
      }}>
      {children}
    </UserContext.Provider>
  )
}
