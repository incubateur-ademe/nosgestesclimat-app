interface PendingCommit {
  timeout: ReturnType<typeof setTimeout>
  commit: () => void
}

export interface CommitScheduler {
  schedule: (delayMs: number, commit: () => void) => void
  flush: () => void
  cancel: () => void
}

/** Debounce the staged answer commit until its delay elapses or it is flushed. */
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
