interface PendingCommit {
  timeout: ReturnType<typeof setTimeout>
  commit: () => void
}

/** Debounces a single staged answer commit. */
export interface CommitScheduler {
  /** Schedule `commit` after `delayMs`, replacing any pending commit. */
  schedule: (delayMs: number, commit: () => void) => void
  /** Run the pending commit immediately, if any. */
  flush: () => void
  /** Drop the pending commit, if any. */
  cancel: () => void
}

/** Create a debouncer that keeps at most one commit pending. */
export function createCommitScheduler(): CommitScheduler {
  let pending: PendingCommit | undefined

  const cancel = () => {
    if (!pending) return
    clearTimeout(pending.timeout)
    pending = undefined
  }

  const flush = () => {
    if (!pending) return
    const { commit } = pending
    cancel()
    commit()
  }

  return {
    schedule: (delayMs, commit) => {
      cancel()
      pending = {
        timeout: setTimeout(flush, delayMs),
        commit,
      }
    },
    flush,
    cancel,
  }
}
