/** What the simulator needs from a logger: failures and anomalies. */
export interface Logger {
  warn(message: string, meta?: Record<string, unknown>): void
  error(error: Error, meta?: Record<string, unknown>): void
}

/** A caught value as an Error, keeping a non-Error as its cause. */
export function toError(value: unknown): Error {
  if (value instanceof Error) return value
  return new Error(
    typeof value === 'string'
      ? value
      : `Non-error value thrown: ${String(value)}`,
    { cause: value }
  )
}
