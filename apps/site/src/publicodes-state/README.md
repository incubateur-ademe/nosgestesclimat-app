# Publicodes State

This internal library contains context/providers and hooks to manage the publicodes user and form state for the Nos Gestes Climat webapp.

## Providers

- The [UserProvider](./providers/userProvider/provider.tsx) encapsulates the app code and exposes user session and tutorial state via `useUser`.

- The [SimulatorProvider](./providers/simulatorProvider/provider.tsx) holds the simulation state (`situation`, `foldedSteps`, `status`) and exposes the simulator and answer drafts to its children (`useSimulator`, `useAnswerDrafts`).

- The [FormFlowProvider](./providers/formProvider/provider.tsx) should be encapsulated inside the `SimulatorProvider`. This provider coordinates the URL-driven form flow (current question, remaining/forgotten questions, navigation actions). It allows its children to call `useFormFlow` (or `useOptionalFormFlow` where the provider may be absent).

## Hooks

- [useUser](./hooks/useUser/useUser.ts)

- [useSimulator](./hooks/useSimulator/useSimulator.ts)

- [useAnswerDrafts](./hooks/useAnswerDrafts/useAnswerDrafts.ts)

- [useFormFlow](./hooks/useFormFlow/useFormFlow.ts)

- [useRule](./hooks/useRule/useRule.ts)

- [useQuestion](./hooks/useQuestion/useQuestion.ts)
