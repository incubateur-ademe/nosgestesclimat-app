export type AuthenticationMode = 'signIn' | 'signUp'

/** Where the user entered the authentication flow. */
export type AuthOrigin =
  | 'results'
  | 'simulation-email'
  | 'poll'
  | 'action-plan'
  | 'navigation'
  | 'sitemap'
  | 'unauthorized'
  | 'group'
  | 'organisation'
  | 'direct'
