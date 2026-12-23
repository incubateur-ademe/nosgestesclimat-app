import { faker } from '@faker-js/faker'
import type { DottedName, Persona } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import personas from '@incubateur-ademe/nosgestesclimat/public/personas-fr.json' with { type: 'json' }
import type Engine from 'publicodes'
import type { Situation } from 'publicodes'
import { createTestEngine } from '../../simulation-computation/factories/engine.factory.ts'
import { getComputedResults } from '../../simulations/helpers/get-computed-results.ts'
import type { ComputedResults } from '../../simulations/validators/computed-results.schema.ts'

export type PersonaName = keyof typeof personas

export const personaNames = Object.keys(personas) as PersonaName[]

if (personaNames.length === 0) {
  throw new Error('The model ships no persona to seed simulations from.')
}

export interface PersonaComputation {
  name: string
  situation: Situation<DottedName>
  computedResults: ComputedResults
}

/**
 * Computed once per persona and kept for the process' lifetime: a simulation is
 * only a copy of its persona's answers, so reading one twice is pure waste.
 */
const computationCache = new Map<PersonaName, PersonaComputation>()
const personaEnginesCache = new Map<PersonaName, Engine<DottedName>>()

const readPersona = (name: PersonaName): Persona => personas[name] as Persona

let modelEngine: Engine<DottedName> | undefined

/** The model's engine, parsed once: each persona's engine is a copy of it. */
const getModelEngine = (): Engine<DottedName> => {
  modelEngine ??= createTestEngine(
    rules as Parameters<typeof createTestEngine>[0]
  ) as unknown as Engine<DottedName>

  return modelEngine
}

/**
 * The model's engine, in the situation of the persona: what the persona's
 * computation and simulations are evaluated with. Kept for the process'
 * lifetime, it evaluates the model once per persona however many simulations
 * are drawn from it.
 */
export const getPersonaEngine = (name: PersonaName): Engine<DottedName> => {
  const cached = personaEnginesCache.get(name)
  if (cached) return cached

  const personaEngine = getModelEngine().shallowCopy()
  personaEngine.setSituation(readPersona(name).situation)

  personaEnginesCache.set(name, personaEngine)

  return personaEngine
}

/**
 * The computation of a persona, computed on first ask and kept for the
 * process' lifetime.
 */
export const getPersonaComputation = (
  name: PersonaName,
  engine: Engine<DottedName>
): PersonaComputation => {
  const cached = computationCache.get(name)
  if (cached) return cached

  const persona = readPersona(name)
  const computation: PersonaComputation = {
    name: persona.nom,
    situation: persona.situation,
    computedResults: getComputedResults(engine),
  }

  computationCache.set(name, computation)

  return computation
}

/**
 * The persona a simulation is answered from, drawn at random — any persona
 * describes a plausible answer, and the point of the demo data is to look like
 * a set of answers rather than to be reproducible.
 *
 * The model only ships a handful of personas, so the same one is naturally
 * drawn several times: its computation is cached, which is what keeps seeding
 * dozens of simulations affordable.
 */
export const pickPersonaName = (): PersonaName =>
  faker.helpers.arrayElement(personaNames)
