import { IframeOptionsProvider } from '@/app/[locale]/_components/mainLayoutProviders/IframeOptionsContext'
import MainHooks from '@/app/[locale]/_components/mainLayoutProviders/MainHooks'
import QueryClientProviderWrapper from '@/app/[locale]/_components/mainLayoutProviders/QueryClientProviderWrapper'
import { CookieConsentProvider } from '@/components/cookies/useCookieManagement'
import ErrorBoundary from '@/components/error/ErrorBoundary'
import { SimulationMetaProvider } from '@/components/providers/SimulationMetaProvider'
import PRNumberHook from '@/components/providers/simulationProviders/PRNumberHook'
import type { Simulation } from '@/helpers/server/model/simulations'
import { SimulatorProvider } from '@/publicodes-state'
import UserProvider from '@/publicodes-state/providers/userProvider/provider'
import { faker } from '@faker-js/faker'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json'
import '@testing-library/jest-dom'
import type { RenderOptions } from '@testing-library/react'
import { render } from '@testing-library/react'
import type { ComponentProps, ReactElement } from 'react'
import { vi } from 'vitest'
import { stringifyModel } from '../server/model/models'

// Mock useRules
vi.mock('@/hooks/useRules', () => ({
  useRules: () => ({
    data: rules,
    isLoading: false,
    isFetched: true,
  }),
}))

// Mock getGeolocation with a valid region
vi.mock('@/services/geolocation/get-geolocation', () => ({
  getGeolocation: () => Promise.resolve({ code: 'FR', name: 'France' }),
}))

// Default mock values
const defaultSimulation: Simulation = {
  id: faker.string.uuid(),
  date: new Date(),
  situation: {},
  foldedSteps: [],
  model: stringifyModel({
    region: 'FR',
    locale: 'fr',
    version: { publishedTag: 'v12.10.1' },
  }),
  updatedAt: new Date().toISOString(),
  computedResults: {
    carbone: {
      bilan: 0,
      categories: {
        transport: 0,
        alimentation: 0,
        logement: 0,
        divers: 0,
        'services sociétaux': 0,
      } as Record<DottedName, number>,
      subcategories: {} as Record<DottedName, number>,
    },
    eau: {
      bilan: 0,
      categories: {
        transport: 0,
        alimentation: 0,
        logement: 0,
        divers: 0,
        'services sociétaux': 0,
      } as Record<DottedName, number>,
      subcategories: {} as Record<DottedName, number>,
    },
  },
  status: 'not_started',
}

const defaultUser = {
  userId: faker.string.uuid(),
  name: faker.person.fullName(),
  email: faker.internet.email(),
}

const defaultState = {
  user: defaultUser,
  simulations: [defaultSimulation],
  currentSimulationId: defaultSimulation.id,
  updateCurrentSimulation: vi.fn(),
}

interface ProviderConfig {
  errorBoundary?: boolean
  queryClient?: boolean
  user?: boolean
  iframeOptions?: boolean
  mainHooks?: boolean
  engine?: boolean
  PRNumber?: boolean
  cookieConsent?: boolean
}

const TestWrapper = ({
  children,
  providers,
  simulation,
  userProviderProps,
}: {
  children: ReactElement
  providers: ProviderConfig
  simulation?: Simulation
  userProviderProps?: ComponentProps<typeof UserProvider>
}) => {
  let wrapped = children

  if (providers.engine) {
    wrapped = (
      <SimulatorProvider
        rules={rules as unknown as NGCRules}
        initialState={simulation}>
        {wrapped}
      </SimulatorProvider>
    )
    if (simulation) {
      wrapped = (
        <SimulationMetaProvider id={simulation.id} model={simulation.model}>
          {wrapped}
        </SimulationMetaProvider>
      )
    }
  }

  if (providers.mainHooks) {
    wrapped = (
      <>
        <MainHooks />
        {wrapped}
      </>
    )
  }

  if (providers.iframeOptions) {
    wrapped = <IframeOptionsProvider>{wrapped}</IframeOptionsProvider>
  }

  if (providers.user) {
    wrapped = (
      <UserProvider userSession={userProviderProps?.userSession ?? null}>
        {wrapped}
      </UserProvider>
    )
  }

  if (providers.queryClient) {
    wrapped = <QueryClientProviderWrapper>{wrapped}</QueryClientProviderWrapper>
  }

  if (providers.cookieConsent) {
    wrapped = <CookieConsentProvider>{wrapped}</CookieConsentProvider>
  }

  if (providers.errorBoundary) {
    wrapped = <ErrorBoundary>{wrapped}</ErrorBoundary>
  }

  return (
    <>
      {providers.PRNumber && <PRNumberHook setPRNumber={() => {}} />}
      {wrapped}
    </>
  )
}

export const renderWithWrapper = (
  ui: ReactElement,
  {
    user = defaultUser,
    currentSimulation = defaultSimulation,
    simulations = [defaultSimulation],
    providers = {
      queryClient: true,
      errorBoundary: true,
      cookieConsent: true,
    },
    ...options
  }: RenderOptions & {
    user?: Partial<typeof defaultUser>
    currentSimulation?: Partial<typeof defaultSimulation>
    simulations?: Simulation[]
    providers?: ProviderConfig
  } = {}
) => {
  const userMerged = {
    ...defaultUser,
    ...user,
  }

  localStorage.setItem(
    'nosgestesclimat::v3',
    JSON.stringify({
      ...defaultState,
      user: userMerged,
      simulations,
      currentSimulationId: currentSimulation?.id ?? defaultSimulation?.id,
    })
  )

  const userProviderProps: ComponentProps<typeof UserProvider> | undefined =
    providers.user
      ? {
          userSession: null,
        }
      : undefined

  return render(
    <TestWrapper
      providers={providers}
      simulation={simulations.at(0)}
      userProviderProps={userProviderProps}>
      {ui}
    </TestWrapper>,
    options
  )
}
