export type FlagDefinition =
  { kind: 'boolean' } | { kind: 'variant'; variants: readonly string[] }

export const FLAGS = {
  'abc-test-layout-catalogue': {
    kind: 'variant',
    variants: ['control', 'test-fond-blanc', 'test-fond-bleu'],
  },
  'abc-test-action-card': {
    kind: 'variant',
    variants: ['control', 'cta', 'teaser-cta'],
  },
  'ab-test-slider-housing-surface': {
    kind: 'variant',
    variants: ['control', 'slider'],
  },
  'ab-test-nombre-postes': {
    kind: 'variant',
    variants: ['control', '5-postes'],
  },
  'ab-test-housing-members': {
    kind: 'variant',
    variants: ['control', 'detailed'],
  },
  'ab-test-airplane-travel': {
    kind: 'variant',
    variants: ['control', 'new-airplane-question'],
  },
} as const satisfies Record<string, FlagDefinition>

export type FeatureFlagName = keyof typeof FLAGS

type FlagValueMap = {
  [K in FeatureFlagName]: (typeof FLAGS)[K] extends {
    kind: 'variant'
    variants: readonly (infer V)[]
  }
    ? V
    : boolean
}

export type FeatureFlagValue<K extends FeatureFlagName> = FlagValueMap[K]

export type DefaultFlagValues = FlagValueMap
