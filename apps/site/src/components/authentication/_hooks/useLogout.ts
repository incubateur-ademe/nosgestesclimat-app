'use client'

import { STORAGE_KEY } from '@/constants/storage'
import { useUser } from '@/publicodes-state'
import { logout } from '@/services/auth/logout'
import { PostHog } from '@/services/tracking/Posthog'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import { useCallback } from 'react'

const posthog = new PostHog()

/** Drops the local user, then ends the server session: the action redirects home. */
export function useLogout() {
  const { setUser } = useUser()

  return useCallback(async () => {
    safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify({}))
    setUser(null)
    posthog.resetIdentity()

    await logout()
  }, [setUser])
}
