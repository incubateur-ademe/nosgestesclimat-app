import type { Locale } from '@/i18nConfig'

declare module '@getbrevo/brevo'

export interface DefaultPageProps<
  T = {
    params: Record<string, string | string[]>
    searchParams?: Record<string, string | string[] | undefined>
  },
> {
  params: Promise<{ locale: Locale } & T['params']>
  searchParams?: Promise<
    Record<string, string | string[] | undefined> & T['searchParams']
  >
}

export type SkipLinksDisplayed = Set<'main' | 'navigation' | 'footer'>

export type Entries<T> = {
  [K in keyof T]-?: [K, T[K]]
}[keyof T][]
