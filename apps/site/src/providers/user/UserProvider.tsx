'use client'

import { STORAGE_KEY } from '@/constants/storage'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import { useEffect, useState, type PropsWithChildren } from 'react'
import UserContext, { type Tutorials } from './context'

function readStoredTutorials(): Tutorials {
  if (typeof window === 'undefined') return {}
  try {
    const parsedStorage = JSON.parse(
      safeLocalStorage.getItem(STORAGE_KEY) || '{}'
    )
    return parsedStorage.tutorials ?? {}
  } catch {
    return {}
  }
}

interface Props {
  userSession: UserSession
}

export default function UserProvider({
  children,
  userSession,
}: PropsWithChildren<Props>) {
  const [user, setUser] = useState(userSession)
  const [tutorials, setTutorials] = useState<Tutorials>(readStoredTutorials)

  useEffect(() => {
    const currentStorage = JSON.parse(
      safeLocalStorage.getItem(STORAGE_KEY) || '{}'
    )
    const updatedStorage = { ...currentStorage, tutorials }
    safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify(updatedStorage))
  }, [tutorials])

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
