import { useIsClient } from '@/hooks/useIsClient'
import { safeSessionStorage } from '@/utils/browser/safeSessionStorage'
import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

export const useDebug = () => {
  const searchParams = useSearchParams()

  const isClient = useIsClient()
  const debugInQueryParams = Boolean(searchParams.get('debug'))

  useEffect(() => {
    if (debugInQueryParams && isClient) {
      safeSessionStorage.setItem('debug', 'true')
    }
  }, [debugInQueryParams, isClient])

  if (!isClient) return false

  return debugInQueryParams || Boolean(safeSessionStorage.getItem('debug'))
}
