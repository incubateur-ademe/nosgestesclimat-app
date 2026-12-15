'use client'

import userContext, {
  type Tutorials,
  type User,
} from '@/providers/user/context'
import { useCallback, useContext } from 'react'

/** Read and update user session and tutorial visibility state. */
export default function useUser() {
  const { user, setUser, tutorials, setTutorials } = useContext(userContext)

  const updateName = useCallback(
    (name: string) =>
      setUser((prevUser: User | null) => prevUser && { ...prevUser, name }),
    [setUser]
  )

  const hideTutorial = (tutorial: string) =>
    setTutorials((prevTutorials: Tutorials) => ({
      ...prevTutorials,
      [tutorial]: true,
    }))

  const showTutorial = (tutorial: string) =>
    setTutorials((prevTutorials: Tutorials) => ({
      ...prevTutorials,
      [tutorial]: false,
    }))

  return {
    user,
    setUser,
    updateName,
    tutorials,
    showTutorial,
    hideTutorial,
  }
}
