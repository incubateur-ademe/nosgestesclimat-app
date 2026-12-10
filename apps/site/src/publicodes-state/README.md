# Publicodes State

This interval library contains context/providers and hooks to manage the publicodes user and form state for the Nos Gestes Climat webapp.

## Providers

- The [UserProvider](./providers/userProvider/provider.tsx) should encapsulate at the higher level the app code. It allows to call the `useUser` hook inside its children. It contains all the logic relative to instantiating and updating the user state.

- The [EngineProvider](./providers/engineProvider/provider.tsx) should be encapsulated inside the `UserProvider` (as it needs access to the simulations saved inside the user state). It exposes the simulator and answer drafts to its children (`useSimulator`, `useAnswerDrafts`).

- The [FormFlowProvider](./providers/formProvider/provider.tsx) should be encapsulated inside the `EngineProvider`. This provider coordinates the URL-driven form flow (current question, remaining/forgotten questions, navigation actions). It allows its children to call `useFormFlow` (or `useOptionalFormFlow` where the provider may be absent).

## Hooks

- [useUser](./hooks/useUser/useUser.ts)

- [useSimulator](./hooks/useSimulator/useSimulator.ts)

- [useAnswerDrafts](./hooks/useAnswerDrafts/useAnswerDrafts.ts)

- [useFormFlow](./hooks/useFormFlow/useFormFlow.ts)

- [useRule](./hooks/useRule/useRule.ts)

- [useQuestion](./hooks/useQuestion/useQuestion.ts)

- [useCurrentSimulation](./hooks/useCurrentSimulation/useCurrentSimulation.ts)
