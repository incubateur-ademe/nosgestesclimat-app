import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import Engine from 'publicodes'

/** An engine on the real model, as the site builds it. */
export const engine = new Engine<DottedName>(rules as never, {
  logger: { log() {}, warn() {}, error() {} },
  strict: {
    situation: false,
    noOrphanRule: false,
    checkPossibleValues: false,
    noCycleRuntime: false,
  },
  warn: { cyclicReferences: false, situationIssues: false },
})
