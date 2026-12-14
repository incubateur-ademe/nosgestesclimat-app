# Publicodes State

This internal library contains context/providers and hooks to manage the publicodes user and form state for the Nos Gestes Climat webapp.

## Providers

- [UserProvider](./providers/userProvider/provider.tsx) encapsulates the app code and exposes user session and tutorial state via `useUser`.

- [SimulatorProvider](./providers/simulatorProvider/provider.tsx) holds the simulation state (`situation`, `foldedSteps`, `status`) and co-locates `useSimulator`, `useOptionalSimulator`, and `useAnswerDrafts`.

- [FormFlowProvider](./providers/formProvider/provider.tsx) sits inside `SimulatorProvider`, coordinates the URL-driven form flow, and co-locates `useFormFlow` and `useOptionalFormFlow`.

## Hooks

- [useUser](./hooks/useUser/useUser.ts)

- [useRule](./hooks/useRule/useRule.ts)

- [useQuestion](./hooks/useQuestion/useQuestion.ts)

- [useQuestionWrite](./hooks/useQuestionWrite/useQuestionWrite.ts)
