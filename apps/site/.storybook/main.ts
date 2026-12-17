import type { StorybookConfig } from '@storybook/nextjs'
import { webpackFinal } from './webpack-config.ts'

// Review apps serve the static build under `/storybook`. The manager's asset
// paths are relative, so the `<base>` keeps them under that prefix.
const isReviewAppBuild = process.env.STORYBOOK_REVIEW_APP === 'true'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@storybook/addon-onboarding',
    '@chromatic-com/storybook',
    '@storybook/addon-vitest',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    'msw-storybook-addon',
  ],
  framework: {
    name: '@storybook/nextjs',
    options: {},
  },
  features: {
    experimentalRSC: true,
  },
  managerHead: (head) =>
    isReviewAppBuild ? `<base href="/storybook/" />${head}` : head,
  staticDirs: ['../public'],
  webpackFinal,
}
export default config
