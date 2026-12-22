import type { FootprintSourceToggleTrigger } from '@/components/results/carbonFootprint/FootprintSourceAccordionItem'
import type { Locale } from '@/i18nConfig'
import type { CookieState } from '@/services/tracking/cookieStateStore'
import type { AuthenticationMode } from '@/types/authentication'
import type { DottedName, NodeValue } from '@incubateur-ademe/nosgestesclimat'
import type { Intent } from '@nosgestesclimat/core/features/auth/schemas/auth.schema'
interface PosthogProps {
  question?: DottedName | null
  label?: string
  answer?: NodeValue | string
  timeSpentOnQuestion?: number
  simulationId?: string
  timeSpentOnSimulation?: number
  bilanCarbone?: number
  bilanEau?: number
  bilanRepas?: number
  actionType?: 'précédent' | 'suivant' | 'passer'
  state?: 'opened' | 'closed'
  locale?: string //should be Locale
  category?: string
  status?: 'authenticated' | 'unauthenticated'
  cookieState?: CookieState
  age?: string
  location?: string
  intent?: Intent
  inputMethod?: 'slider' | 'text'
}

// Form

export const captureClickFormNav = ({
  question,
  answer,
  timeSpentOnQuestion,
  actionType,
}: PosthogProps) => {
  return {
    eventName: 'click form nav',
    properties: {
      actionType,
      question,
      answer,
      timeSpentOnQuestion,
    },
  }
}

export const captureClickSuggestion = ({
  question,
  answer,
  label,
}: PosthogProps) => {
  return {
    eventName: 'click form suggestion',
    properties: {
      question,
      answer: answer,
      suggestion: label,
    },
  }
}

export const captureClickPlatsDiet = ({
  option,
  checked,
}: {
  option: 'vegetarien' | 'vegetalien'
  checked: boolean
}) => {
  return {
    eventName: 'click plats diet option',
    properties: {
      question: 'alimentation . déjeuner et dîner . par semaine',
      option,
      checked,
    },
  }
}

export const captureHousingSurfaceAnswer = ({
  question,
  answer,
  inputMethod,
}: PosthogProps) => {
  return {
    eventName: 'housing surface answered',
    properties: {
      question,
      answer,
      inputMethod,
    },
  }
}

export const captureClickInfo = ({ question, state }: PosthogProps) => {
  return {
    eventName: 'click form info',
    properties: {
      question,
      state,
    },
  }
}
export const captureSubQuestion = ({ question, state }: PosthogProps) => {
  return {
    eventName: 'click form sub-question',
    properties: {
      question,
      state,
    },
  }
}

export const captureSimulationFirstQuestionSeen = ({
  question,
}: PosthogProps) => {
  return {
    eventName: 'simulation first question seen',
    properties: {
      question,
    },
  }
}

export const captureSimulationStarted = ({ question }: PosthogProps) => {
  return {
    eventName: 'simulation started',
    properties: {
      question,
    },
  }
}

export const captureSimulationCompleted = ({
  bilanCarbone,
  bilanEau,
  bilanRepas,
  timeSpentOnSimulation,
  simulationId,
  age,
  location,
}: PosthogProps) => {
  return {
    eventName: 'simulation completed',
    properties: {
      bilanCarbone,
      bilanEau,
      bilanRepas,
      simulationId,
      timeSpentOnSimulation,
      age,
      location,
    },
  }
}

// Orga

export const captureClickFunFactsPlus = {
  eventName: 'click poll fun facts plus',
}

export const captureDownloadFunFactsPlus = {
  eventName: 'download poll fun facts plus',
}

export const captureDownloadPollQRCode = {
  eventName: 'download poll QR code',
}

export const captureExportPollData = {
  eventName: 'export poll data',
}

// Footer

export const captureClickLanguage = ({
  locale,
}: PosthogProps): {
  eventName: string
  properties: {
    locale: Locale
  }
} => ({
  eventName: 'Header click change language ',
  properties: {
    locale: locale as Locale,
  },
})

// Compte U

export const captureLoginComplete = {
  eventName: 'Connexion - Verification code validé',
}

export const captureSignupComplete = {
  eventName: 'Mon Espace - Inscription - Verification code validé',
}

export const captureAmisCreationConnexionComplete = {
  eventName: 'Amis Creation - Verification code validé',
}

export const captureOrganisationsLoginComplete = {
  eventName: 'Organisations Login - Verification code validé',
}

/**
 * A successful code validation, which the page-based events above cannot
 * tell apart: `isNewUser` distinguishes a first account creation from a
 * return visit.
 */
export const captureAuthCompletion = ({
  mode,
  intent,
}: {
  mode: AuthenticationMode
  intent?: Intent
}) => ({
  eventName: 'authentication completed',
  properties: {
    isNewUser: mode === 'signUp',
    intent,
  },
})

export const captureClickSubmitEmail = ({
  mode,
  intent,
}: {
  mode?: AuthenticationMode
  intent?: Intent
}) => {
  return {
    eventName: 'click submit email',
    properties: {
      mode,
      intent,
    },
  }
}

// User Account

export const captureClickHeaderMonEspace = ({
  status,
  state,
}: PosthogProps) => ({
  eventName: 'click header mon espace',
  properties: {
    status,
    state,
  },
})

export const captureClickShareSimulationButton = {
  eventName: 'click share simulation button',
}

// Results

export const captureClickFootprintSourcesExpandButton = {
  eventName: 'click results footprint sources expand button',
}

export const captureClickFootprintSourcesCollapseButton = {
  eventName: 'click results footprint sources collapse button',
}

export const captureFootprintSourceOpened = ({
  footprintSource,
  rank,
  footprintSharePercent,
  differenceFromAverageKg,
  trigger,
}: {
  footprintSource: string
  /** 1-based position in the list */
  rank: number
  footprintSharePercent: number
  differenceFromAverageKg: number
  /** `auto` for the source opened on load */
  trigger: FootprintSourceToggleTrigger
}) => ({
  eventName: 'results footprint source opened',
  properties: {
    footprint_source: footprintSource,
    rank,
    footprint_share_percent: footprintSharePercent,
    difference_from_average_kg: differenceFromAverageKg,
    trigger,
  },
})

// Cookies

export const captureCookieBannerStatus = ({ cookieState }: PosthogProps) => ({
  eventName: 'Cookie banner status',
  properties: {
    posthogCookie: cookieState?.posthog,
    googleTagCookie: cookieState?.googleTag,
  },
})

export const accountDeletionCompleted = {
  eventName: 'account_deletion_completed',
}
